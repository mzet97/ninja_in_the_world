import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { withIdempotency } from '@/lib/idempotency';
import { createIdempotencyService } from '@/lib/idempotency/service';
import { tracingMiddleware } from '@/lib/observability/middleware';

interface TransformationRequest {
  transformationId: string;
  action: 'activate' | 'deactivate';
}

interface TransformationResponse {
  success: boolean;
  data: {
    transformationId: string;
    transformationName: string;
    action: string;
    userId: string;
    timestamp: string;
    effects?: any;
  };
}

async function transformationHandler(req: NextRequest): Promise<NextResponse> {
  try {
    const body: TransformationRequest = await req.json();
    const userId = req.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        {
          type: '/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'User ID is required',
          instance: req.url,
        },
        { status: 401 }
      );
    }

    // Validate request body
    if (!body.transformationId || !body.action) {
      return NextResponse.json(
        {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'Missing required fields: transformationId or action',
          instance: req.url,
          errors: {
            transformationId: !body.transformationId ? ['Transformation ID is required'] : [],
            action: !body.action ? ['Action is required'] : [],
          },
        },
        { status: 400 }
      );
    }

    // Validate action
    const validActions = ['activate', 'deactivate'];
    if (!validActions.includes(body.action)) {
      return NextResponse.json(
        {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'Invalid action',
          instance: req.url,
          errors: {
            action: [`Must be one of: ${validActions.join(', ')}`],
          },
        },
        { status: 400 }
      );
    }

    // Check if transformation exists
    const { data: transformation, error: transformationError } = await supabase
      .from('transformacoes')
      .select('id, nome, descricao, nivel_minimo, requisitos, efeitos')
      .eq('id', body.transformationId)
      .single();

    if (transformationError || !transformation) {
      return NextResponse.json(
        {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Transformation not found',
          instance: req.url,
        },
        { status: 404 }
      );
    }

    // Check if user has unlocked this transformation
    const { data: unlockedTransformation, error: unlockError } = await supabase
      .from('transformacoes_desbloqueadas')
      .select('id, data_desbloqueio')
      .eq('usuario_id', userId)
      .eq('transformacao_id', body.transformationId)
      .single();

    if (!unlockedTransformation) {
      return NextResponse.json(
        {
          type: '/errors/transformation-not-unlocked',
          title: 'Transformation Not Unlocked',
          status: 400,
          detail: 'This transformation has not been unlocked by the user',
          instance: req.url,
          errors: {
            transformationId: ['Transformation not unlocked by user'],
          },
        },
        { status: 400 }
      );
    }

    // Get user info to check level requirements
    const { data: user, error: userError } = await supabase
      .from('usuarios')
      .select('id, nivel')
      .eq('id', userId)
      .single();

    if (userError || !user) {
      return NextResponse.json(
        {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'User not found',
          instance: req.url,
        },
        { status: 404 }
      );
    }

    // Check level requirement
    if (user.nivel < transformation.nivel_minimo) {
      return NextResponse.json(
        {
          type: '/errors/insufficient-level',
          title: 'Insufficient Level',
          status: 400,
          detail: 'User level is too low for this transformation',
          instance: req.url,
          errors: {
            level: [`Required: ${transformation.nivel_minimo}, Current: ${user.nivel}`],
          },
        },
        { status: 400 }
      );
    }

    // Record transformation action in audit log
    const { data: auditLog, error: auditError } = await supabase
      .from('auditoria_transformacoes')
      .insert({
        usuario_id: userId,
        transformacao_id: body.transformationId,
        acao: body.action,
        data_acao: new Date().toISOString(),
        ip_address: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
        user_agent: req.headers.get('user-agent') || 'unknown',
        metadados: {
          nivel_usuario: user.nivel,
          nivel_minimo_transformacao: transformation.nivel_minimo,
        },
      })
      .select()
      .single();

    if (auditError) {
      return NextResponse.json(
        {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to record transformation action',
          instance: req.url,
        },
        { status: 500 }
      );
    }

    const response: TransformationResponse = {
      success: true,
      data: {
        transformationId: body.transformationId,
        transformationName: transformation.nome,
        action: body.action,
        userId: userId,
        timestamp: auditLog.data_acao,
        effects: transformation.efeitos,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Transformation error:', error);
    return NextResponse.json(
      {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred while processing the transformation',
        instance: req.url,
      },
      { status: 500 }
    );
  }
}

// Export the handler wrapped with idempotency and tracing middleware
export const POST = tracingMiddleware(
  withIdempotency(transformationHandler, {
    service: createIdempotencyService(),
    endpoint: '/api/transformations',
  })
);
import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email é obrigatório' })
    .email('Informe um email válido'),
  password: z
    .string({ required_error: 'Senha é obrigatória' })
    .min(8, 'Senha deve ter no mínimo 8 caracteres')
    .regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_+\-={}:;"'<>,.?/]{8,}$/,
      'Senha deve conter letras e números'),
})

export const registerSchema = z.object({
  nome: z
    .string({ required_error: 'Seu nome é obrigatório' })
    .min(2, 'Seu nome deve ter pelo menos 2 caracteres')
    .max(50, 'Seu nome não pode exceder 50 caracteres'),
  email: z
    .string({ required_error: 'Email é obrigatório' })
    .email('Informe um email válido'),
  password: z
    .string({ required_error: 'Senha é obrigatória' })
    .min(8, 'Senha deve ter no mínimo 8 caracteres')
    .regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_+\-={}:;"'<>,.?/]{8,}$/,
      'Senha deve conter letras e números'),
  characterName: z
    .string({ required_error: 'Nome do personagem é obrigatório' })
    .min(3, 'Nome do personagem deve ter pelo menos 3 caracteres')
    .max(30, 'Nome do personagem não pode exceder 30 caracteres')
    .regex(/^[A-Za-z0-9\s]+$/, 'Use apenas letras, números e espaços'),
  vilarejo: z
    .string({ required_error: 'Vilarejo é obrigatório' })
    .min(1, 'Selecione um vilarejo'),
})

export type LoginFormData = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>
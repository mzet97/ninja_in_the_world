import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock para console.log e outros métodos de console
const mockConsole = {
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
};

// Mock do console global
global.console = { ...console, ...mockConsole };

// Mock para process.env
vi.stubEnv('NODE_ENV', 'test');

// Limpar mocks após cada teste
afterEach(() => {
  vi.clearAllMocks();
});

// Restaurar tudo após todos os testes
afterAll(() => {
  vi.restoreAllMocks();
});
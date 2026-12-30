/**
 * Configuração opcional do botão "Valeu Demais".
 * O jogo continua 100% gratuito — qualquer contribuição é voluntária
 * para ajudar a criar novos jogos, fases e personagens.
 *
 * Para ativar os pagamentos reais, basta preencher sua chave Pix
 * e/ou seu link de apoio (LivePix, Mercado Pago, PayPal, Ko-fi, Buy Me a Coffee, Stripe).
 */
export const SUPPORT_CONFIG = {
  creatorName: 'Criador de As Aventuras do Pássaro e o Céu de Doces',
  pixKey: '048998636375',
  pixKeyType: 'Celular',
  supportUrl: '', // Opcional: link externo (LivePix, Mercado Pago, PayPal ou Ko-fi)
  suggestedAmounts: [2, 5, 10, 20],
} as const;

export function getSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

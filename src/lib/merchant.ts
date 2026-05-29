const merchantIdPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,63}$/;

export type MerchantContext = {
  merchantId: string;
  accessCode: string;
};

export function isValidMerchantId(value: string): boolean {
  return merchantIdPattern.test(value);
}

export function normalizeMerchantId(value: string): string {
  return value.trim();
}

export function parseMerchantContext(body: Record<string, unknown>): MerchantContext {
  const merchantId = typeof body.merchantId === "string" ? normalizeMerchantId(body.merchantId) : "";
  const accessCode = typeof body.accessCode === "string" ? body.accessCode.trim() : "";

  if (!isValidMerchantId(merchantId)) {
    throw new Error("merchantId must be 3-64 characters and use letters, numbers, underscores, or dashes.");
  }

  if (accessCode.length < 8) {
    throw new Error("accessCode must be at least 8 characters long.");
  }

  return { merchantId, accessCode };
}
// Phone number validation for Tanzania
export function validateTanzanianPhone(phone: string): { valid: boolean; cleaned: string; error?: string } {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, "");
  
  // Tanzania phone formats:
  // Local: 0XXXXXXXXX (10 digits starting with 0)
  // International: 255XXXXXXXXX (12 digits starting with 255)
  // Short: XXXXXXXXX (9 digits without prefix)
  
  if (cleaned.length === 9) {
    // Valid 9-digit format (without country code or leading 0)
    if (/^[67]\d{8}$/.test(cleaned)) {
      return { valid: true, cleaned: `255${cleaned}` };
    }
    return { valid: false, cleaned, error: "Namba ya simu si sahihi. Inapaswa kuanza na 6 au 7" };
  }
  
  if (cleaned.length === 10) {
    // Local format with leading 0
    if (/^0[67]\d{8}$/.test(cleaned)) {
      return { valid: true, cleaned: `255${cleaned.substring(1)}` };
    }
    return { valid: false, cleaned, error: "Namba ya simu si sahihi. Inapaswa kuanza na 06 au 07" };
  }
  
  if (cleaned.length === 12) {
    // International format with 255
    if (/^255[67]\d{8}$/.test(cleaned)) {
      return { valid: true, cleaned };
    }
    return { valid: false, cleaned, error: "Namba ya simu si sahihi. Inapaswa kuanza na 2556 au 2557" };
  }
  
  return { 
    valid: false, 
    cleaned, 
    error: "Namba ya simu si sahihi. Ingiza namba ya Tanzania yenye tarakimu 9-12" 
  };
}

// Amount validation
export function validateAmount(amount: number): { valid: boolean; error?: string } {
  if (!amount || isNaN(amount)) {
    return { valid: false, error: "Kiasi cha malipo hakipo" };
  }
  
  if (amount < 100) {
    return { valid: false, error: "Kiasi cha chini ni TZS 100" };
  }
  
  if (amount > 1000000) {
    return { valid: false, error: "Kiasi cha juu ni TZS 1,000,000" };
  }
  
  return { valid: true };
}

// UUID validation
export function validateUUID(id: string, fieldName: string): { valid: boolean; error?: string } {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  
  if (!id || !uuidRegex.test(id)) {
    return { valid: false, error: `${fieldName} si sahihi` };
  }
  
  return { valid: true };
}

// PIN validation (4-6 digits)
export function validatePIN(pin: string): { valid: boolean; error?: string } {
  if (!pin || !/^\d{4,6}$/.test(pin)) {
    return { valid: false, error: "PIN lazima iwe tarakimu 4-6" };
  }
  return { valid: true };
}

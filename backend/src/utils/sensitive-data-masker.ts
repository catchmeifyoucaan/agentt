import logger from './logger';

// Regex patterns for common sensitive data types
const sensitivePatterns = {
  API_KEY: /(?:api_key|token|auth_token|secret)[\s=:]['"]?([a-zA-Z0-9_\-]{16,})['"]?/gim,
  UUID: /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g,
  IP_ADDRESS: /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g,
  EMAIL: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  PASSWORD: /(?:password|pwd|pass)[\s=:]['"]?([a-zA-Z0-9!@#$%^&*()_\-+=]{6,})['"]?/gim,
  CREDENTIALS: /(?:username|user|login)[\s=:]['"]?([a-zA-Z0-9_\-]{3,})['"]?.*?(?:password|pwd|pass)[\s=:]['"]?([a-zA-Z0-9!@#$%^&*()_\-+=]{6,})['"]?/gim,
  // More specific patterns could be added here
};

class SensitiveDataMasker {
  /**
   * Recursively masks sensitive data within a JSON object (or string).
   * It identifies sensitive fields by key names and applies regex patterns to their string values.
   */
  maskSensitiveData(data: any): any {
    if (data === null || typeof data === 'undefined') {
      return data;
    }

    if (Array.isArray(data)) {
      return data.map(item => this.maskSensitiveData(item));
    }

    if (typeof data === 'object') {
      const maskedData: any = {};
      for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
          const lowerKey = key.toLowerCase();
          const value = data[key];

          // Check for sensitive key names first
          if (
            lowerKey.includes('key') ||
            lowerKey.includes('token') ||
            lowerKey.includes('secret') ||
            lowerKey.includes('password') ||
            lowerKey.includes('credential') ||
            lowerKey.includes('auth')
          ) {
            maskedData[key] = '[REDACTED]';
          } else if (typeof value === 'string') {
            maskedData[key] = this.applyRegexMasks(value);
          } else if (typeof value === 'object') {
            maskedData[key] = this.maskSensitiveData(value);
          } else {
            maskedData[key] = value;
          }
        }
      }
      return maskedData;
    }

    if (typeof data === 'string') {
      return this.applyRegexMasks(data);
    }

    return data;
  }

  private applyRegexMasks(text: string): string {
    let maskedText = text;
    for (const patternName in sensitivePatterns) {
      // Use type assertion here as sensitivePatterns is a Record<string, RegExp>
      const pattern = (sensitivePatterns as Record<string, RegExp>)[patternName];
      maskedText = maskedText.replace(pattern, (match, group1) => {
        // If the pattern has a capturing group (e.g., for the actual value), redact that group
        // Otherwise, redact the entire match
        if (group1) {
          return match.replace(group1, '[REDACTED]');
        }
        return '[REDACTED]';
      });
    }
    return maskedText;
  }
}

export default new SensitiveDataMasker();

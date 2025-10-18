/**
 * Thai Language Context Analyzer
 * Helps bot understand Thai casual speech patterns
 */

export class ThaiContextAnalyzer {
  /**
   * Patterns that indicate acknowledgment/agreement (not errors)
   */
  private static ACKNOWLEDGMENT_PATTERNS = [
    /ได้\s*(ค่ะ|ครับ|เลย|นะ|ไม่ติด)/i,
    /โอเค|ok|okay/i,
    /ไม่\s*มี\s*ปัญหา/i,
    /เข้าใจ\s*(แล้ว|ละ|ครับ|ค่ะ)/i,
    /รับทราบ/i,
    /ได้\s*เลย/i,
  ];

  /**
   * Patterns that indicate laughter/joking (not errors)
   */
  private static LAUGHTER_PATTERNS = [
    /5{2,}/,
    /ฮ่า+/i,
    /ฮื+อ+/i,
    /ล้อ\s*เล่น/i,
    /เล่น\s*ๆ/i,
  ];

  /**
   * Polite particles that don't require bot response
   */
  private static POLITE_PARTICLES = [
    /^(ครับ|ค่ะ|จ้า|จ๊ะ|นะ|เนอะ)$/i,
    /^(ขอบคุณ|ขอบใจ)\s*(ครับ|ค่ะ|นะ)?$/i,
  ];

  /**
   * Stop/silence commands in Thai
   */
  private static STOP_COMMANDS = [
    /พัก\s*(ก่อน|หน่อย|นะ)/i,
    /(ออก|ไป|หยุด|เงียบ)\s*(ไป|ก่อน|นะ|ซะ)?/i,
    /อย่า\s*(ตอบ|พูด|แทรก)/i,
    /ปิด\s*ปาก/i,
    /เอา\s*(บอท|bot)\s*ออก\s*ไป/i,
    /shut\s*up/i,
    /stop\s*(it|responding)?/i,
    /be\s*quiet/i,
  ];

  /**
   * Casual conversation between others (bot should ignore)
   */
  private static CASUAL_CONVERSATION_INDICATORS = [
    /^(อ้อ|แหม|เออ|อืม|ครับ|ค่ะ)$/i,
    /^(จริง|ด้วย|เหมือนกัน)\s*(เหรอ|หรอ|ครับ|ค่ะ)?$/i,
    /^\d+$/,  // Just numbers
  ];

  /**
   * Check if message is a stop command
   */
  static isStopCommand(text: string): boolean {
    const trimmed = text.trim();
    return this.STOP_COMMANDS.some(pattern => pattern.test(trimmed));
  }

  /**
   * Check if message is just acknowledgment (doesn't need bot response)
   */
  static isAcknowledgment(text: string): boolean {
    const trimmed = text.trim();
    return this.ACKNOWLEDGMENT_PATTERNS.some(pattern => pattern.test(trimmed)) ||
           this.POLITE_PARTICLES.some(pattern => pattern.test(trimmed)) ||
           this.LAUGHTER_PATTERNS.some(pattern => pattern.test(trimmed));
  }

  /**
   * Check if message is casual conversation (bot should ignore unless mentioned)
   */
  static isCasualConversation(text: string): boolean {
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > 200) return false;

    return this.CASUAL_CONVERSATION_INDICATORS.some(pattern => pattern.test(trimmed));
  }

  /**
   * Check if message is a simple greeting or thanks (quick response)
   */
  static isSimpleMessage(text: string): boolean {
    const trimmed = text.trim().toLowerCase();

    const simplePatterns = [
      /^(hi|hey|hello|สวัสดี|หวัดดี)/i,
      /^(thanks|thank you|ขอบคุณ|ขอบใจ)/i,
      /^(bye|goodbye|บาย|ลาก่อน)/i,
      /^(ok|okay|โอเค|ได้)/i,
    ];

    return simplePatterns.some(pattern => pattern.test(trimmed));
  }

  /**
   * Get a quick response for simple messages
   */
  static getQuickResponse(text: string): string | null {
    const trimmed = text.trim().toLowerCase();

    if (/^(hi|hey|hello|สวัสดี|หวัดดี)/i.test(trimmed)) {
      return 'สวัสดีครับ! มีอะไรให้ช่วยไหมครับ?';
    }

    if (/^(thanks|thank you|ขอบคุณ|ขอบใจ)/i.test(trimmed)) {
      return 'ยินดีครับ! 😊';
    }

    if (/^(bye|goodbye|บาย|ลาก่อน)/i.test(trimmed)) {
      return 'ลาก่อนครับ!';
    }

    return null;
  }
}

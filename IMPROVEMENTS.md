# Bot Improvements - Thai Context & Smart Behavior

## สรุปการปรับปรุง

เอกสารนี้อธิบายการปรับปรุง Slack bot เพื่อให้ทำงานได้ดีขึ้นในบริบทการใช้งานจริง โดยเฉพาะการรองรับภาษาไทยและพฤติกรรมที่ชาญฉลาดขึ้น

## 🎯 ปัญหาที่แก้ไข

### 1. ✅ Trigger Logic - ตอบเฉพาะเมื่อถูก Mention
**ปัญหาเดิม:** Bot ตอบทุกข้อความในช่อง แม้ไม่ได้ถูก mention

**การแก้ไข:**
- Bot จะตอบเฉพาะเมื่อ:
  - ถูก @mention ใน channel
  - ข้อความใน Direct Message (DM)
  - มีการอัปโหลดไฟล์พร้อม @mention
- ไม่ตอบสนองต่อการสนทนาระหว่างคนอื่นใน channel

**ไฟล์ที่แก้ไข:** `src/slack-handler.ts`
- เพิ่ม parameter `isMention: boolean` ใน `handleMessage()`
- แก้ไข `setupEventHandlers()` เพื่อส่ง flag นี้อย่างถูกต้อง

### 2. ✅ Thai Language Context Awareness
**ปัญหาเดิม:** Bot ไม่เข้าใจภาษาพูดภาษาไทย เช่น "ได้ค่าไม่ติด" ตีความเป็น error

**การแก้ไข:**
สร้าง `ThaiContextAnalyzer` เพื่อรู้จักรูปแบบภาษาไทย:

#### Acknowledgment Patterns (ไม่ต้องตอบ)
- "ได้ครับไม่ติด" - โอเค ไม่มีปัญหา
- "ได้ค่ะเลย" - ตกลง
- "เข้าใจแล้ว" - รับทราบ
- "รับทราบ" - acknowledge
- "ขอบคุณ" - แค่ขอบคุณ
- "ครับ/ค่ะ" - อนุมัติเท่านั้น

#### Laughter Patterns (ไม่ใช่ปัญหา)
- "555", "5555+" - หัวเราะ
- "ฮ่าๆ", "ฮืออ" - หัวเราะ
- "ล้อเล่น", "เล่นๆ" - ล้อเล่น

#### Casual Conversation (ไม่ต้องแทรก)
- "อ้อ", "แหม", "เออ", "อืม"
- "จริงเหรอ", "ด้วย", "เหมือนกัน"
- ตัวเลขอย่างเดียว

**ไฟล์ใหม่:** `src/thai-context.ts`

### 3. ✅ Silent Mode Mechanism
**ปัญหาเดิม:** เมื่อบอกให้หยุด เช่น "นายไปพักก่อน" bot ยังตอบต่อ

**การแก้ไข:**
เพิ่มระบบ Silent Mode ที่รู้จักคำสั่งหยุดภาษาไทย:

#### Stop Commands
- "พักก่อน", "พักหน่อย", "พักนะ"
- "ออกไป", "หยุด", "เงียบ"
- "อย่าตอบ", "อย่าพูด", "อย่าแทรก"
- "ปิดปาก"
- "เอาบอทออกไป"
- "shut up", "stop", "be quiet"

**พฤติกรรม:**
1. เมื่อได้รับคำสั่งหยุด → ตั้ง `session.silentMode = true`
2. Bot ตอบ: "🤫 รับทราบครับ จะไม่ตอบในชุดข้อความนี้ (ถ้าต้องการให้ตอบอีก ให้ mention ฉันใหม่)"
3. ไม่ตอบข้อความใดๆ ใน thread นั้นจนกว่าจะถูก mention อีกครั้ง
4. การ mention ใหม่จะ clear silent mode อัตโนมัติ

**ไฟล์ที่แก้ไข:**
- `src/types.ts` - เพิ่ม `silentMode` และ `silentUntil` ใน `ConversationSession`
- `src/slack-handler.ts` - implement silent mode logic

### 4. ✅ Quick Response System
**ปัญหาเดิม:** คำถามง่ายๆ ใช้เวลา "Thinking..." นานเกินไป

**การแก้ไข:**
เพิ่มระบบตอบด่วนสำหรับข้อความง่ายๆ โดยไม่ต้องเรียก Claude Agent:

#### Simple Messages (ตอบทันที)
- "hi", "hello", "สวัสดี", "หวัดดี" → "สวัสดีครับ! มีอะไรให้ช่วยไหมครับ?"
- "thanks", "ขอบคุณ" → "ยินดีครับ! 😊"
- "bye", "ลาก่อน" → "ลาก่อนครับ!"

**ผลลัพธ์:**
- ไม่มี "🤔 Thinking..." delay
- ตอบภายใน < 1 วินาที
- ประหยัด API costs

## 📁 ไฟล์ที่สร้าง/แก้ไข

### ไฟล์ใหม่
1. **`src/thai-context.ts`** - Thai language context analyzer
   - `isStopCommand()` - ตรวจจับคำสั่งหยุด
   - `isAcknowledgment()` - ตรวจจับการตอบรับ
   - `isCasualConversation()` - ตรวจจับการสนทนาสบายๆ
   - `isSimpleMessage()` - ตรวจจับข้อความง่าย
   - `getQuickResponse()` - สร้างคำตอบด่วน

### ไฟล์ที่แก้ไข
2. **`src/types.ts`**
   ```typescript
   export interface ConversationSession {
     // ... existing fields
     silentMode?: boolean;      // เพิ่ม
     silentUntil?: Date;        // เพิ่ม
   }
   ```

3. **`src/slack-handler.ts`**
   - Import `ThaiContextAnalyzer`
   - เพิ่ม parameter `isMention` ใน `handleMessage()`
   - เพิ่ม logic ตรวจสอบ stop commands
   - เพิ่ม silent mode checking
   - เพิ่ม quick response system
   - เพิ่ม acknowledgment/casual filtering
   - แก้ไข `setupEventHandlers()` เพื่อส่ง `isMention` flag

## 🔄 Flow การทำงานใหม่

```
ข้อความเข้ามา
    ↓
[Check 1] ถูก mention หรือเป็น DM หรือไม่?
    ↓ ไม่ → ไม่ตอบ (ignore)
    ↓ ใช่
[Check 2] เป็นคำสั่งหยุดหรือไม่?
    ↓ ใช่ → เปิด Silent Mode → ตอบว่ารับทราบ → จบ
    ↓ ไม่
[Check 3] Session อยู่ใน Silent Mode หรือไม่?
    ↓ ใช่ (และไม่ได้ mention) → ไม่ตอบ → จบ
    ↓ ไม่ (หรือได้ mention) → ปิด Silent Mode
[Check 4] เป็นข้อความง่ายหรือไม่? (hi, thanks, bye)
    ↓ ใช่ → ตอบทันที → จบ
    ↓ ไม่
[Check 5] เป็น Acknowledgment/Casual หรือไม่?
    ↓ ใช่ → ไม่ตอบ → จบ
    ↓ ไม่
[Process normally] → ส่งไปยัง Claude Agent
```

## 📊 ผลลัพธ์ที่คาดหวัง

### ก่อนปรับปรุง
- ❌ Bot ตอบทุกข้อความใน channel
- ❌ "ได้ค่าไม่ติด" → Bot คิดว่าเป็น error report
- ❌ "พักก่อน" → Bot ยังตอบต่อ
- ❌ "hi" → ใช้เวลา 3-5 วินาทีในการ think

### หลังปรับปรุง
- ✅ Bot ตอบเฉพาะเมื่อถูก @mention หรือใน DM
- ✅ "ได้ค่าไม่ติด" → Bot รู้ว่าเป็น acknowledgment, ไม่ตอบ
- ✅ "พักก่อน" → Bot ตอบ "🤫 รับทราบครับ..." แล้วหยุดจริงๆ
- ✅ "hi" → ตอบทันที "สวัสดีครับ! มีอะไรให้ช่วยไหมครับ?" (< 1 วินาที)

## 🚀 วิธีใช้งาน

### การใช้งานปกติ
```
# ใน channel - ต้อง mention
@ClaudeBot ช่วยวิเคราะห์โค้ดนี้หน่อย

# ใน DM - ไม่ต้อง mention
ช่วยสร้าง API endpoint ใหม่
```

### การใช้ Silent Mode
```
# เปิด Silent Mode
@ClaudeBot พักก่อน
# หรือ
@ClaudeBot เอาบอทออกไป

# Bot จะตอบ:
# 🤫 รับทราบครับ จะไม่ตอบในชุดข้อความนี้...

# หลังจากนั้น bot จะไม่ตอบในthread นี้

# ถ้าต้องการให้กลับมาตอบ
@ClaudeBot กลับมาช่วยหน่อย  # จะ clear silent mode อัตโนมัติ
```

### Quick Responses
```
@ClaudeBot hi
# ตอบทันที: "สวัสดีครับ! มีอะไรให้ช่วยไหมครับ?"

@ClaudeBot ขอบคุณนะ
# ตอบทันที: "ยินดีครับ! 😊"
```

## 🧪 การทดสอบ

### Test Case 1: Mention Only Response
```bash
# ใน channel
User1: เมื่อกี้ error อะไรหรอ          # Bot ไม่ตอบ (ไม่ได้ mention)
User2: ได้ค่าไม่ติด                    # Bot ไม่ตอบ (acknowledgment)
User3: @ClaudeBot ช่วยดูหน่อย          # Bot ตอบ (ถูก mention)
```

### Test Case 2: Silent Mode
```bash
User: @ClaudeBot ช่วยวิเคราะห์...      # Bot ตอบปกติ
User: พักก่อน                          # Bot: "🤫 รับทราบครับ..."
User: @ClaudeBot มีอะไรอีกไหม          # Bot ไม่ตอบ (ไม่ mention)
User: อะไรก็ได้                        # Bot ไม่ตอบ (silent)
User: @ClaudeBot กลับมา                # Bot กลับมาตอบ (mention)
```

### Test Case 3: Quick Response
```bash
User: @ClaudeBot hi                    # < 1s: "สวัสดีครับ!"
User: @ClaudeBot ขอบคุณ                # < 1s: "ยินดีครับ! 😊"
```

### Test Case 4: Thai Context
```bash
User: @ClaudeBot ทำงานได้ไหม           # Bot ตอบปกติ
User: ได้ค่าไม่ติด                     # Bot ไม่ตอบ (acknowledgment)
User: 555 ตลกดี                        # Bot ไม่ตอบ (laughter)
User: ครับ                             # Bot ไม่ตอบ (polite particle)
```

## 🔧 Configuration

ไม่มี configuration เพิ่มเติม - ทำงานอัตโนมัติทันทีหลัง deploy

## 📝 Notes

1. **Silent Mode Scope**: ทำงานระดับ thread/conversation
   - Thread แต่ละ thread มี silent mode แยกกัน
   - DM แต่ละคนมี silent mode แยกกัน

2. **Thai Pattern Matching**: ใช้ regex ที่ยืดหยุ่น
   - รองรับการพิมพ์ผิดบ้างเล็กน้อย
   - รองรับทั้ง "ครับ" และ "ค่ะ"
   - Case-insensitive

3. **Performance**:
   - Quick responses ไม่เรียก API → ไม่มีค่าใช้จ่าย
   - Thai pattern checking ทำงานที่ client → เร็วมาก
   - Silent mode ช่วยลด noise และค่าใช้จ่าย

4. **Backwards Compatibility**:
   - ไม่กระทบการทำงานเดิม
   - Session เก่าที่ไม่มี `silentMode` จะทำงานปกติ
   - สามารถ rollback ได้โดยลบ ThaiContextAnalyzer checks

## 🐛 Known Limitations

1. Thai pattern matching อาจมี edge cases ที่พลาด - สามารถเพิ่ม patterns ใน `thai-context.ts` ได้
2. Silent mode ไม่มี timeout - ถ้าต้องการให้หมดอายุอัตโนมัติ ใช้ `silentUntil` field
3. Quick responses เป็น hardcoded - ถ้าต้องการ dynamic responses ต้องแก้ใน `getQuickResponse()`

## 🔮 Future Enhancements

1. **Auto-expire Silent Mode**: ใช้ `silentUntil` เพื่อหมดอายุหลัง X ชั่วโมง
2. **Learning System**: เรียนรู้ patterns ใหม่จาก user feedback
3. **Multilingual**: รองรับภาษาอื่นๆ นอกจากไทย
4. **Admin Commands**: คำสั่งพิเศษสำหรับ admins (force wake, stats, etc.)
5. **Analytics**: track silent mode usage, quick response rate

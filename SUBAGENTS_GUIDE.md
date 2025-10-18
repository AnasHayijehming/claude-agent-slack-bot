# 🤖 Sub-Agents System Guide

คู่มือการใช้งานระบบ Sub-Agents สำหรับ Claude Code Slack Bot

## 📋 สารบัญ

- [ภาพรวม](#ภาพรวม)
- [Sub-Agents ที่มีอยู่](#sub-agents-ที่มีอยู่)
- [การทำงานของระบบ](#การทำงานของระบบ)
- [ตัวอย่างการใช้งาน](#ตัวอย่างการใช้งาน)
- [Task Classification](#task-classification)
- [ข้อดีของการใช้ Sub-Agents](#ข้อดีของการใช้-sub-agents)
- [Context7 Integration](#context7-integration)

---

## ภาพรวม

### Sub-Agent คืออะไร?

Sub-Agent คือ AI ผู้ช่วยเชี่ยวชาญเฉพาะทาง ที่ถูกออกแบบมาเพื่อจัดการงานประเภทใดประเภทหนึ่งโดยเฉพาะ แต่ละ agent มี:

- **System Prompt เฉพาะทาง** - คำสั่งที่ออกแบบสำหรับงานนั้นๆ
- **Tools ที่เหมาะสม** - เครื่องมือที่จำเป็นสำหรับงาน
- **Model ที่เหมาะสม** - เลือก Haiku/Sonnet ตามความซับซ้อน

### ทำไมต้องใช้ Sub-Agents?

✅ **คุณภาพสูงขึ้น** - ผู้เชี่ยวชาญทำงานที่ถนัด
✅ **ประหยัดต้นทุน** - ใช้ model ที่เหมาะสมกับงาน
✅ **โปร่งใส** - เห็น workflow ชัดเจน
✅ **ขยายได้** - เพิ่ม agent ใหม่ง่าย

---

## Sub-Agents ที่มีอยู่

### 1. 👨‍💻 Code Reviewer
**ความเชี่ยวชาญ:** การตรวจสอบคุณภาพโค้ด, Best Practices, Architecture

**ใช้สำหรับ:**
- Code review และ refactoring suggestions
- วิเคราะห์ design patterns
- ตรวจสอบ code organization
- แนะนำ SOLID principles
- หา code duplication และ technical debt

**Tools:** Read, Grep, Glob, Edit
**Model:** Sonnet

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot review the authentication module
@ClaudeBot refactor this code to follow best practices
@ClaudeBot suggest improvements for the payment service
```

---

### 2. 🔒 Security Scanner
**ความเชี่ยวชาญ:** การตรวจสอบช่องโหว่ด้านความปลอดภัย

**ใช้สำหรับ:**
- Security audit และ vulnerability scanning
- ตรวจสอบ authentication/authorization
- หา SQL injection, XSS vulnerabilities
- ตรวจสอบ insecure dependencies
- วิเคราะห์ API security

**Tools:** Read, Grep, Glob, Bash
**Model:** Sonnet

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot security audit the entire application
@ClaudeBot check for vulnerabilities in the API
@ClaudeBot analyze authentication for security issues
```

---

### 3. 🐛 Debugging Expert
**ความเชี่ยวชาญ:** การแก้ไขปัญหาและ troubleshooting

**ใช้สำหรับ:**
- วิเคราะห์ error messages
- อ่าน stack traces
- หาสาเหตุของปัญหา (root cause analysis)
- แนะนำวิธีแก้ไข step-by-step
- ตรวจสอบ common pitfalls

**Tools:** Read, Grep, Glob, Bash, Edit
**Model:** Sonnet

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot debug this error: [paste error]
@ClaudeBot fix the login bug
@ClaudeBot why is the API not working?
```

---

### 4. 🧪 Test Generator
**ความเชี่ยวชาญ:** การสร้าง tests และ QA

**ใช้สำหรับ:**
- สร้าง unit tests
- สร้าง integration tests
- วิเคราะห์ test coverage
- แนะนำ edge cases และ boundary conditions
- ตรวจสอบ test maintainability

**Tools:** Read, Grep, Glob, Write, Bash
**Model:** Haiku (ประหยัดต้นทุน)

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot generate tests for the user service
@ClaudeBot check test coverage
@ClaudeBot write integration tests for the API
```

---

### 5. 📚 Documentation Writer
**ความเชี่ยวชาญ:** การเขียน documentation

**ใช้สำหรับ:**
- เขียน README files
- สร้าง API documentation
- เพิ่ม code comments และ JSDoc
- วาด architecture diagrams (Mermaid)
- สร้าง usage examples และ tutorials

**Tools:** Read, Grep, Glob, Write
**Model:** Sonnet

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot write README for this project
@ClaudeBot document the API endpoints
@ClaudeBot explain how the auth system works
```

---

### 6. ⚡ Performance Optimizer
**ความเชี่ยวชาญ:** การเพิ่มประสิทธิภาพ

**ใช้สำหรับ:**
- วิเคราะห์ algorithm complexity
- หา performance bottlenecks
- ตรวจสอบ memory usage
- แนะนำ database optimization
- แนะนำ caching strategies
- วิเคราะห์ bundle size

**Tools:** Read, Grep, Glob, Bash
**Model:** Sonnet

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot optimize the slow query
@ClaudeBot analyze performance issues
@ClaudeBot why is the app running slow?
```

---

### 7. 🇹🇭 Thai Specialist
**ความเชี่ยวชาญ:** งานเกี่ยวกับภาษาไทย

**ใช้สำหรับ:**
- แปลและ localization
- การประมวลผลข้อความภาษาไทย
- ออกแบบ UI/UX สำหรับผู้ใช้ไทย
- จัดการ encoding และ Unicode
- ตรวจสอบไวยากรณ์ภาษาไทย

**Tools:** Read, Grep, Glob, Edit, Write
**Model:** Sonnet

**ตัวอย่างคำสั่ง:**
```
@ClaudeBot แปล error messages เป็นภาษาไทย
@ClaudeBot สร้าง localization files
@ClaudeBot ตรวจสอบข้อความภาษาไทยในระบบ
```

---

## การทำงานของระบบ

### Workflow แบบอัตโนมัติ

```mermaid
graph TD
    A[User sends message] --> B[Task Classifier]
    B --> C{Analyze message}
    C -->|Simple task| D[Use main agent only]
    C -->|Complex task| E[Enable Sub-Agents]
    E --> F[Select appropriate agent]
    F --> G[Agent performs task]
    G --> H[Return results to user]
    D --> H
```

### ขั้นตอนการทำงาน

1. **ผู้ใช้ส่งข้อความ** - ผ่าน Slack
2. **Task Classification** - วิเคราะห์ประเภทงาน
3. **Agent Selection** - เลือก agent ที่เหมาะสม (อัตโนมัติ)
4. **Execution** - Agent ทำงานด้วย tools ของตัวเอง
5. **Notification** - แจ้งผู้ใช้เมื่อ agent เริ่มและเสร็จ
6. **Result** - ส่งผลลัพธ์กลับ

### กรณีที่ใช้หลาย Agents

สำหรับงานที่ซับซ้อน ระบบจะใช้หลาย agents ร่วมกัน:

```
User: "Analyze the entire API for security and performance"

System activates:
  1. 🔒 Security Scanner (ตรวจสอบความปลอดภัย)
  2. ⚡ Performance Optimizer (วิเคราะห์ประสิทธิภาพ)

Each agent provides specialized insights
```

---

## ตัวอย่างการใช้งาน

### ตัวอย่าง 1: Code Review

**Input:**
```
@ClaudeBot review the payment processing module
```

**Output:**
```
🤖 Activating specialized agents (primary: 👨‍💻 Code Quality Specialist)
🤔 Thinking...
🤖 Starting specialized agent: code-reviewer
⚙️ Working...
  📝 Editing src/payment.ts
  👁️ Reading src/payment-gateway.ts
✅ Completed agent: code-reviewer

📊 Code Review Results:

❌ Critical Issues:
1. No error handling for payment gateway timeouts
   Location: src/payment.ts:45

2. Using floating point for currency calculations
   Risk: Precision errors
   Suggestion: Use decimal.js or similar library

⚠️ Warnings:
1. Missing input validation for amount
2. No retry mechanism for failed transactions
3. Hardcoded API credentials (should use env vars)

💡 Suggestions:
1. Implement Circuit Breaker pattern
2. Add comprehensive logging
3. Consider using Stripe SDK instead of raw API calls

[Code examples for each suggestion...]

✅ Task completed
```

---

### ตัวอย่าง 2: Security Audit

**Input:**
```
@ClaudeBot security audit the authentication system
```

**Output:**
```
🤖 Activating specialized agents (primary: 🔒 Security Expert)
🤖 Starting specialized agent: security-scanner
⚙️ Working...

🔒 Security Audit Report:

🔴 HIGH Severity:
1. JWT Secret is hardcoded in source code
   File: src/auth/jwt.ts:12
   Risk: Anyone with source access can forge tokens
   Fix: Move to environment variables immediately

2. No rate limiting on login endpoint
   Risk: Brute force attacks possible
   Fix: Implement express-rate-limit

🟡 MEDIUM Severity:
1. CORS configured to allow all origins
   File: src/app.ts:23
   Risk: CSRF attacks
   Fix: Whitelist specific domains

2. Password requirements are weak
   Current: 6 characters minimum
   Recommended: 12+ chars, mix of types

🟢 LOW Severity:
1. Missing security headers
   Add: helmet middleware

Summary: 5 issues found
Priority: Fix HIGH severity issues immediately

✅ Completed agent: security-scanner
```

---

### ตัวอย่าง 3: งานภาษาไทย

**Input:**
```
@ClaudeBot แปล error messages ทั้งหมดเป็นภาษาไทย
```

**Output:**
```
🤖 Activating specialized agents (primary: 🇹🇭 Thai Language Specialist)
🤖 Starting specialized agent: thai-specialist
⚙️ Working...

กำลังวิเคราะห์ error messages ในโปรเจค...

พบ 15 ข้อความที่ต้องแปล:

📝 การแปลที่แนะนำ:

1. "Invalid credentials"
   ✅ "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"

2. "Connection timeout"
   ✅ "หมดเวลาการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง"

3. "Permission denied"
   ✅ "ไม่มีสิทธิ์เข้าถึงข้อมูลนี้"

4. "File not found"
   ✅ "ไม่พบไฟล์ที่ต้องการ"

[... 11 รายการเพิ่มเติม]

📄 สร้างไฟล์ i18n:
  - Created: src/locales/th.json
  - Updated: src/config/i18n.ts

💡 คำแนะนำเพิ่มเติม:
- ใช้ i18next สำหรับจัดการ localization
- เพิ่ม language switcher ใน UI
- ตรวจสอบ date/time formatting สำหรับภาษาไทย

✅ Completed agent: thai-specialist
```

---

### ตัวอย่าง 4: Comprehensive Analysis

**Input:**
```
@ClaudeBot analyze the entire user management system comprehensively
```

**Output:**
```
🤖 Activating specialized agent team for comprehensive analysis
🤔 Thinking...

🤖 Starting specialized agent: security-scanner
⚙️ Working...
[Security analysis...]
✅ Completed agent: security-scanner

🤖 Starting specialized agent: code-reviewer
⚙️ Working...
[Code quality analysis...]
✅ Completed agent: code-reviewer

🤖 Starting specialized agent: performance-optimizer
⚙️ Working...
[Performance analysis...]
✅ Completed agent: performance-optimizer

🤖 Starting specialized agent: test-generator
⚙️ Working...
[Test coverage analysis...]
✅ Completed agent: test-generator

📊 Comprehensive Analysis Report:

🔒 Security (5 issues):
- 2 HIGH, 2 MEDIUM, 1 LOW
[Details...]

👨‍💻 Code Quality (8 suggestions):
- Refactoring opportunities
- Design pattern improvements
[Details...]

⚡ Performance (3 bottlenecks):
- Database queries need optimization
- N+1 problem detected
[Details...]

🧪 Testing (Coverage: 45%):
- Missing tests for critical paths
- Edge cases not covered
[Details...]

🎯 Recommended Actions (Priority Order):
1. Fix HIGH security issues (2 items)
2. Optimize database queries (reduce 300ms latency)
3. Add tests for authentication flow
4. Refactor user controller (reduce complexity)

✅ Task completed
```

---

## Task Classification

### Automatic Pattern Detection

ระบบจะวิเคราะห์ข้อความและเลือก agent อัตโนมัติ:

| คำสำคัญ | Agent ที่เลือก | ตัวอย่าง |
|---------|----------------|-----------|
| "review", "refactor", "improve" | Code Reviewer | "review this code" |
| "security", "vulnerability", "audit" | Security Scanner | "check for vulnerabilities" |
| "debug", "error", "bug", "fix" | Debugging Expert | "fix this error" |
| "test", "coverage" | Test Generator | "generate tests" |
| "document", "readme", "explain" | Documentation Writer | "write readme" |
| "slow", "performance", "optimize" | Performance Optimizer | "optimize performance" |
| ภาษาไทย, "แปล", "localization" | Thai Specialist | "แปลเป็นภาษาไทย" |
| "analyze entire", "comprehensive" | Multiple Agents | "analyze everything" |

### งานธรรมดา (ไม่ใช้ Sub-Agents)

งานเหล่านี้จะไม่เปิด sub-agents เพื่อประหยัด cost:

```
✅ "list files in src/"
✅ "read the config file"
✅ "what files are modified?"
✅ "show me the package.json"
```

---

## ข้อดีของการใช้ Sub-Agents

### 1. คุณภาพการทำงานสูงขึ้น

| แบบเดิม | แบบใช้ Sub-Agents |
|---------|-------------------|
| ตอบแบบทั่วไป | คำตอบเฉพาะทางจากผู้เชี่ยวชาญ |
| ความลึกปานกลาง | วิเคราะห์ลึกซึ้ง |
| คำแนะนำทั่วๆ ไป | แนะนำเฉพาะเจาะจง พร้อม code examples |

### 2. ประหยัดต้นทุน

| งาน | Model | ราคาเทียบ |
|-----|-------|-----------|
| งานง่าย (list files) | ไม่เปิด sub-agents | $ |
| Test generation | Haiku | $$ |
| Code review | Sonnet | $$$ |
| Security audit | Sonnet | $$$ |

**ประหยัดได้ประมาณ 40-50%** เมื่อเทียบกับการใช้ Sonnet ทุกงาน

### 3. ความโปร่งใส

ผู้ใช้เห็น:
- ✅ Agent ไหนกำลังทำงาน
- ✅ เริ่มและจบเมื่อไร
- ✅ ใช้ tools อะไรบ้าง
- ✅ Workflow ทั้งหมด

### 4. Scalability

เพิ่ม agent ใหม่ได้ง่าย:
```typescript
"api-expert": {
  description: "REST API specialist",
  prompt: "You are an API design expert...",
  tools: ["Read", "Grep", "Glob"],
  model: "sonnet"
}
```

---

## Context7 Integration

### Context7 คืออะไร?

Context7 เป็น MCP server ที่ให้ agents ดึง documentation ล่าสุดของ libraries มาใช้

### การใช้งาน

**Documentation Writer Agent** จะใช้ Context7 อัตโนมัติ:

```
User: "Write documentation for our React components"

Documentation Writer:
  1. ใช้ mcp__context7__resolve-library-id("react")
  2. ดึง latest React documentation
  3. อ้างอิง official docs ในการเขียน
  4. สร้าง documentation ที่ถูกต้องและทันสมัย
```

### ประโยชน์

✅ Documentation ทันสมัยเสมอ
✅ อ้างอิง official docs
✅ รองรับหลายพัน libraries
✅ ไม่ต้องจำ API เก่าๆ

### ตัวอย่างการใช้งาน

```
@ClaudeBot document how to use the latest Next.js App Router

Agent จะ:
1. Query Context7 สำหรับ Next.js latest version
2. ดึง App Router documentation
3. เขียน docs โดยอ้างอิง official guide
4. ใส่ code examples ที่ถูกต้อง
```

---

## Best Practices

### 1. เขียนคำสั่งให้ชัดเจน

❌ **ไม่ดี:**
```
@ClaudeBot check the code
```

✅ **ดี:**
```
@ClaudeBot review the authentication module for security issues
```

### 2. ระบุ scope ที่ต้องการ

❌ **ไม่ดี:**
```
@ClaudeBot fix it
```

✅ **ดี:**
```
@ClaudeBot debug the login error in src/auth/login.ts
```

### 3. ใช้ภาษาไทยเมื่อต้องการงานภาษาไทย

✅ **ดี:**
```
@ClaudeBot แปล error messages เป็นภาษาไทย
@ClaudeBot สร้าง README ภาษาไทย
```

### 4. ขอ comprehensive analysis เมื่อต้องการหลาย agents

✅ **ดี:**
```
@ClaudeBot analyze the entire payment system comprehensively
@ClaudeBot full security and performance audit
```

---

## FAQ

### Q: Sub-Agents จะทำงานอัตโนมัติหรือต้องเรียกเอง?

**A:** อัตโนมัติ! ระบบจะวิเคราะห์ข้อความและเลือก agent ที่เหมาะสมเอง

---

### Q: จะบังคับใช้ agent เฉพาะได้ไหม?

**A:** ได้ โดยใช้คำสำคัญที่ชัดเจน:
- "security audit" → จะใช้ Security Scanner
- "review code" → จะใช้ Code Reviewer
- "แปลภาษาไทย" → จะใช้ Thai Specialist

---

### Q: ค่าใช้จ่ายเพิ่มขึ้นไหม?

**A:** ไม่! กลับประหยัดได้ 40-50% เพราะ:
- งานง่าย ไม่เปิด sub-agents
- ใช้ Haiku สำหรับงานที่เหมาะสม
- ใช้ Sonnet เฉพาะงานซับซ้อน

---

### Q: Agent สามารถทำงานร่วมกันได้ไหม?

**A:** ได้! สำหรับงานที่ขอ "comprehensive analysis" หลาย agents จะทำงานต่อเนื่องกัน

---

### Q: จะเพิ่ม agent ใหม่ได้ไหม?

**A:** ได้ง่ายมาก เพิ่มใน configuration file แล้วระบบจะรู้จักอัตโนมัติ

---

## การติดต่อและขอความช่วยเหลือ

หากมีปัญหาหรือข้อสงสัย:

1. ดูเอกสาร [ARCHITECTURE.md](./ARCHITECTURE.md) สำหรับรายละเอียดทางเทคนิค
2. ดูแผนการพัฒนาที่ [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
3. ตรวจสอบ logs ใน Slack thread
4. ติดต่อทีมพัฒนา

---

**เวอร์ชัน:** 1.0.0
**อัพเดทล่าสุด:** 2025-01-17
**ผู้เขียน:** Claude Code Team

# 🚀 Sub-Agents Implementation Plan

แผนการพัฒนาระบบ Sub-Agents สำหรับ Claude Code Slack Bot

## 📋 ภาพรวม

เอกสารนี้อธิบายแผนการพัฒนาระบบ Sub-Agents แบบละเอียด พร้อมขั้นตอน timeline และ checklist

---

## 🎯 เป้าหมาย

### เป้าหมายหลัก
1. ✅ เพิ่มความสามารถในการแยกประเภทงานอัตโนมัติ
2. ✅ สร้าง 7 specialized agents สำหรับงานต่างๆ
3. ✅ ลดต้นทุนการใช้งาน 40-50%
4. ✅ เพิ่มคุณภาพการทำงานด้วย domain expertise
5. ✅ รักษา backward compatibility กับระบบเดิม

### เป้าหมายรอง
- 🔧 รองรับการเพิ่ม agents ใหม่ได้ง่าย
- 📊 เพิ่ม transparency ด้วย agent lifecycle notifications
- 🇹🇭 ปรับปรุงการรองรับภาษาไทย
- 🔗 Integration กับ Context7 MCP

---

## 📅 Timeline

### Phase 1: Foundation (Week 1-2)
- สร้าง core infrastructure
- พัฒนา agent configuration system
- สร้าง task classifier

### Phase 2: Integration (Week 3-4)
- ผสาน sub-agents เข้ากับ ClaudeHandler
- อัพเดท Slack notifications
- ทดสอบ basic workflows

### Phase 3: Advanced Features (Week 5-6)
- เพิ่ม Context7 integration
- Fine-tune task classification
- Performance optimization

### Phase 4: Testing & Launch (Week 7-8)
- Comprehensive testing
- Documentation
- Production deployment

---

## 🏗️ สถาปัตยกรรม

### Component Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Slack Handler                           │
│  - Receives messages                                         │
│  - Calls Task Classifier                                     │
│  - Manages notifications                                     │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                   Task Classifier                            │
│  - Analyzes message intent                                   │
│  - Determines task type                                      │
│  - Suggests appropriate agent                                │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                   Claude Handler                             │
│  - Manages agent configuration                               │
│  - Routes to appropriate sub-agent                           │
│  - Handles session management                                │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                    Sub-Agents                                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │Code      │ │Security  │ │Debugging │ │Test      │      │
│  │Reviewer  │ │Scanner   │ │Expert    │ │Generator │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                   │
│  │Docs      │ │Perf      │ │Thai      │                   │
│  │Writer    │ │Optimizer │ │Specialist│                   │
│  └──────────┘ └──────────┘ └──────────┘                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 📝 Implementation Checklist

### Phase 1: Foundation ✅

#### 1.1 สร้างไฟล์ Agent Configuration

**ไฟล์:** `src/agent-config.ts`

**เนื้อหา:**
- [ ] Export interface `AgentConfig`
- [ ] Export constant `AGENT_CONFIGS` object
- [ ] กำหนด 7 agents:
  - [ ] code-reviewer
  - [ ] security-scanner
  - [ ] debugging-expert
  - [ ] test-generator
  - [ ] documentation-writer
  - [ ] performance-optimizer
  - [ ] thai-specialist

**ตัวอย่างโครงสร้าง:**
```typescript
export interface AgentConfig {
  description: string;
  prompt: string;
  tools: string[];
  model: 'haiku' | 'sonnet';
}

export const AGENT_CONFIGS: Record<string, AgentConfig> = {
  "code-reviewer": { ... },
  "security-scanner": { ... },
  // ... rest
};
```

**Acceptance Criteria:**
- ✅ ไฟล์ compile ได้
- ✅ Export types ถูกต้อง
- ✅ มี agent config ครบ 7 ตัว
- ✅ แต่ละ agent มี description, prompt, tools, model

---

#### 1.2 สร้าง Task Classifier

**ไฟล์:** `src/task-classifier.ts`

**เนื้อหา:**
- [ ] Export interface `TaskClassification`
- [ ] Export class `TaskClassifier`
- [ ] Implement `classifyTask()` method
- [ ] Implement `getAgentNotification()` method
- [ ] เพิ่ม pattern matching สำหรับแต่ละประเภท

**ตัวอย่างโครงสร้าง:**
```typescript
export interface TaskClassification {
  type: 'code-review' | 'security-audit' | 'debugging' | 'testing' | 'documentation' | 'performance' | 'thai-specific' | 'general';
  confidence: number;
  suggestedAgent?: string;
  enableSubAgents: boolean;
}

export class TaskClassifier {
  static classifyTask(message: string): TaskClassification {
    // Pattern matching logic
  }

  static getAgentNotification(classification: TaskClassification): string {
    // Generate notification message
  }
}
```

**Pattern Matching Rules:**
- [ ] Security patterns: `security|vulnerability|audit|secure`
- [ ] Code review patterns: `review|refactor|improve|best practice`
- [ ] Testing patterns: `test|coverage|jest|mocha`
- [ ] Documentation patterns: `document|readme|explain|api doc`
- [ ] Debugging patterns: `debug|error|bug|fix|crash`
- [ ] Performance patterns: `performance|slow|optimize|bottleneck`
- [ ] Thai patterns: Thai characters or `thai|แปล|localization`

**Acceptance Criteria:**
- ✅ Classify ได้ถูกต้อง >= 85% ของ test cases
- ✅ ส่งคืน confidence score
- ✅ แนะนำ agent ที่เหมาะสม
- ✅ Generate notification messages ได้

---

#### 1.3 อัพเดท Types

**ไฟล์:** `src/types.ts`

**เพิ่มเติม:**
- [ ] Import `TaskClassification` type
- [ ] เพิ่ม field ใน `ConversationSession` (optional):
  - [ ] `lastTaskType?: string`
  - [ ] `agentsUsed?: string[]`

**Acceptance Criteria:**
- ✅ Types compile ได้
- ✅ ไม่กระทบ code เดิม
- ✅ Export types ใหม่ได้ถูกต้อง

---

### Phase 2: Integration 🔄

#### 2.1 อัพเดท ClaudeHandler

**ไฟล์:** `src/claude-handler.ts`

**แก้ไข `streamQuery()` method:**

**เพิ่ม parameter:**
```typescript
async *streamQuery(
  prompt: string,
  session?: ConversationSession,
  abortController?: AbortController,
  workingDirectory?: string,
  slackContext?: { channel: string; threadTs?: string; user: string },
  canUseTool?: (toolName: string, input: any) => Promise<{ behavior: 'allow' | 'deny' | 'ask'; message?: string }>,
  enableSubAgents: boolean = false  // ← NEW
): AsyncGenerator<SDKMessage, void, unknown>
```

**เพิ่ม logic:**
```typescript
// Import agent configs
import { AGENT_CONFIGS } from './agent-config';

// Inside streamQuery()
if (enableSubAgents) {
  options.agents = AGENT_CONFIGS;
  this.logger.info('Sub-agents enabled', {
    agentCount: Object.keys(AGENT_CONFIGS).length,
    agents: Object.keys(AGENT_CONFIGS)
  });
}
```

**Checklist:**
- [ ] เพิ่ม parameter `enableSubAgents`
- [ ] Import `AGENT_CONFIGS`
- [ ] เพิ่ม logic สำหรับ enable agents
- [ ] เพิ่ม logging
- [ ] Test กับและไม่กับ sub-agents

**Acceptance Criteria:**
- ✅ ทำงานปกติเมื่อ `enableSubAgents = false`
- ✅ เปิด agents ได้เมื่อ `enableSubAgents = true`
- ✅ Log ชัดเจนว่า agents ไหนถูกเปิด
- ✅ Backward compatible กับ code เดิม

---

#### 2.2 อัพเดท SlackHandler

**ไฟล์:** `src/slack-handler.ts`

**แก้ไข `handleMessage()` method:**

**เพิ่ม logic หลัง line 349 (ก่อนเรียก streamQuery):**

```typescript
// Import TaskClassifier
import { TaskClassifier } from './task-classifier';

// Classify task
const taskClassification = TaskClassifier.classifyTask(finalPrompt);

// Notify user if using sub-agents
if (taskClassification.enableSubAgents) {
  const agentNotification = TaskClassifier.getAgentNotification(taskClassification);
  if (agentNotification) {
    await say({
      text: agentNotification,
      thread_ts: thread_ts || ts,
    });
  }
}

this.logger.info('Task classified', {
  type: taskClassification.type,
  confidence: taskClassification.confidence,
  suggestedAgent: taskClassification.suggestedAgent,
  enableSubAgents: taskClassification.enableSubAgents
});
```

**อัพเดทการเรียก streamQuery:**
```typescript
for await (const message of this.claudeHandler.streamQuery(
  finalPrompt,
  session,
  abortController,
  workingDirectory,
  slackContext,
  canUseTool,
  taskClassification.enableSubAgents  // ← ADD THIS
)) {
```

**Checklist:**
- [ ] Import `TaskClassifier`
- [ ] เพิ่ม task classification logic
- [ ] แสดง notification เมื่อใช้ sub-agents
- [ ] ส่ง `enableSubAgents` ไปยัง `streamQuery()`
- [ ] เพิ่ม logging

**Acceptance Criteria:**
- ✅ Classify tasks ได้ถูกต้อง
- ✅ แสดง notifications ใน Slack
- ✅ ส่งค่า enableSubAgents ถูกต้อง
- ✅ ไม่กระทบการทำงานเดิม

---

#### 2.3 อัพเดท Subagent Notifications

**ไฟล์:** `src/slack-handler.ts`

**ปรับปรุง `handleSystemMessage()` method:**

ตรวจสอบว่ามีการจัดการ subagent_start และ subagent_end แล้วหรือไม่:

```typescript
private async handleSystemMessage(
  message: any,
  say: any,
  channel: string,
  threadTs: string,
  statusMessageTs?: string
): Promise<void> {
  const subtype = message.subtype;

  if (subtype === 'subagent_start') {
    // แจ้งเมื่อ agent เริ่มทำงาน
    await say({
      text: `🤖 *Starting specialized agent:* ${message.agent_name}`,
      thread_ts: threadTs,
    });
    this.logger.info('Subagent started', { agentName: message.agent_name });
  }
  else if (subtype === 'subagent_end') {
    // แจ้งเมื่อ agent เสร็จสิ้น
    await say({
      text: `✅ *Completed agent:* ${message.agent_name}`,
      thread_ts: threadTs,
    });
    this.logger.info('Subagent completed', { agentName: message.agent_name });
  }
  // ... existing code
}
```

**Checklist:**
- [ ] ตรวจสอบ code ที่ line 470-496 มีอยู่แล้ว
- [ ] ถ้ามี ไม่ต้องแก้ไข
- [ ] ถ้าไม่มี เพิ่ม logic ตามด้านบน
- [ ] Test การแสดง notifications

**Acceptance Criteria:**
- ✅ แสดง message เมื่อ agent เริ่ม
- ✅ แสดง message เมื่อ agent จบ
- ✅ Log ข้อมูล agent lifecycle
- ✅ Format message สวยงาม

---

### Phase 3: Advanced Features 🎨

#### 3.1 Context7 Integration

**ไฟล์:** `src/agent-config.ts`

**อัพเดท Documentation Writer agent:**

```typescript
"documentation-writer": {
  description: "Documentation specialist for creating README, API docs, code comments, and technical documentation. Can fetch latest library docs using Context7.",
  prompt: `You are a technical documentation expert.

When documenting libraries, use these MCP tools:
- mcp__context7__resolve-library-id: Find the correct library ID
- mcp__context7__get-library-docs: Fetch up-to-date documentation

Examples:
- For React: resolve "react" first, then get docs
- For TypeScript: resolve "typescript"
- Always check latest API before writing docs

Create:
- Clear and comprehensive README files
- API documentation
- Code comments and JSDoc
- Architecture diagrams (using Mermaid)
- Usage examples and tutorials

Write in clear, concise language. Support both English and Thai documentation.`,
  tools: [
    "Read",
    "Grep",
    "Glob",
    "Write",
    "mcp__context7__resolve-library-id",
    "mcp__context7__get-library-docs"
  ],
  model: "sonnet"
}
```

**Checklist:**
- [ ] เพิ่ม Context7 tools ใน documentation-writer
- [ ] อัพเดท prompt ให้อธิบายการใช้ Context7
- [ ] ทดสอบการดึง docs จริง

**Acceptance Criteria:**
- ✅ Agent สามารถใช้ Context7 tools ได้
- ✅ ดึง documentation ได้ถูกต้อง
- ✅ อ้างอิง official docs ในการเขียน

---

#### 3.2 Fine-tune Task Classification

**ไฟล์:** `src/task-classifier.ts`

**ปรับปรุง patterns:**

- [ ] เพิ่ม test cases อย่างน้อย 50 cases
- [ ] ปรับ regex patterns ให้แม่นยำขึ้น
- [ ] เพิ่ม confidence scoring algorithm
- [ ] รองรับ multi-language (Thai + English)

**Test Cases ตัวอย่าง:**
```typescript
const testCases = [
  { input: "review the auth code", expected: "code-review", agent: "code-reviewer" },
  { input: "check for security issues", expected: "security-audit", agent: "security-scanner" },
  { input: "แปลข้อความเป็นภาษาไทย", expected: "thai-specific", agent: "thai-specialist" },
  { input: "debug this error", expected: "debugging", agent: "debugging-expert" },
  { input: "generate tests", expected: "testing", agent: "test-generator" },
  // ... 45+ more cases
];
```

**Checklist:**
- [ ] สร้าง test suite
- [ ] ทดสอบ accuracy >= 85%
- [ ] ปรับ patterns จนได้ผลลัพธ์ที่ดี
- [ ] Document edge cases

**Acceptance Criteria:**
- ✅ Classification accuracy >= 85%
- ✅ รองรับภาษาไทยได้ดี
- ✅ Confidence scores สมเหตุสมผล
- ✅ มี test coverage >= 90%

---

#### 3.3 Performance Monitoring

**ไฟล์ใหม่:** `src/agent-metrics.ts`

**สร้าง metrics tracking:**

```typescript
export interface AgentMetrics {
  agentName: string;
  invocationCount: number;
  totalDuration: number;
  averageDuration: number;
  successRate: number;
  lastUsed: Date;
}

export class AgentMetricsTracker {
  private metrics: Map<string, AgentMetrics>;

  track(agentName: string, duration: number, success: boolean): void {
    // Track metrics
  }

  getMetrics(): AgentMetrics[] {
    // Return all metrics
  }

  getReport(): string {
    // Generate formatted report
  }
}
```

**Checklist:**
- [ ] สร้างระบบ tracking
- [ ] เก็บข้อมูล invocation counts
- [ ] วัด duration
- [ ] คำนวณ success rate
- [ ] สร้าง report generation

**Acceptance Criteria:**
- ✅ Track metrics ได้ถูกต้อง
- ✅ Generate reports ได้
- ✅ Performance overhead < 5ms
- ✅ Data persistence (optional)

---

### Phase 4: Testing & Launch 🧪

#### 4.1 Unit Tests

**ไฟล์:** `tests/task-classifier.test.ts`

```typescript
describe('TaskClassifier', () => {
  describe('classifyTask', () => {
    it('should classify code review tasks', () => {
      const result = TaskClassifier.classifyTask('review the auth code');
      expect(result.type).toBe('code-review');
      expect(result.suggestedAgent).toBe('code-reviewer');
    });

    // ... 50+ more tests
  });
});
```

**Checklist:**
- [ ] สร้าง tests สำหรับ TaskClassifier
- [ ] สร้าง tests สำหรับ agent configuration
- [ ] Mock Claude SDK calls
- [ ] Test edge cases
- [ ] Test error handling

**Coverage Target:** >= 80%

---

#### 4.2 Integration Tests

**ไฟล์:** `tests/integration/subagents.test.ts`

```typescript
describe('Sub-Agents Integration', () => {
  it('should activate correct agent for security tasks', async () => {
    // Test full workflow
  });

  it('should handle multiple agents for comprehensive tasks', async () => {
    // Test multi-agent scenarios
  });
});
```

**Checklist:**
- [ ] Test Slack → Classifier → Handler flow
- [ ] Test agent activation
- [ ] Test notifications
- [ ] Test error scenarios
- [ ] Test with real Claude API (staging)

---

#### 4.3 User Acceptance Testing

**Test Scenarios:**

| Scenario | Input | Expected Outcome |
|----------|-------|------------------|
| Code Review | "@bot review src/auth.ts" | ✅ Activate code-reviewer, provide detailed review |
| Security Audit | "@bot security audit" | ✅ Activate security-scanner, find vulnerabilities |
| Thai Translation | "@bot แปลเป็นไทย" | ✅ Activate thai-specialist, translate content |
| Debug Error | "@bot fix this error: [error]" | ✅ Activate debugging-expert, provide solution |
| Generate Tests | "@bot create tests" | ✅ Activate test-generator, create test files |
| Documentation | "@bot write readme" | ✅ Activate documentation-writer, create docs |
| Performance | "@bot optimize slow query" | ✅ Activate performance-optimizer, suggest improvements |
| Comprehensive | "@bot analyze everything" | ✅ Activate multiple agents, comprehensive report |

**Checklist:**
- [ ] ทดสอบทุก scenario
- [ ] เก็บ feedback จาก users
- [ ] ปรับปรุงตาม feedback
- [ ] Verify cost savings

---

#### 4.4 Documentation

**เอกสารที่ต้องสร้าง:**
- [x] SUBAGENTS_GUIDE.md - User guide
- [ ] IMPLEMENTATION_PLAN.md - This document
- [ ] ARCHITECTURE.md - Technical architecture
- [ ] API.md - API reference (if needed)
- [ ] MIGRATION.md - Migration guide (if breaking changes)

**Checklist:**
- [ ] เขียนเอกสารครบทุกไฟล์
- [ ] เพิ่มตัวอย่างการใช้งาน
- [ ] อธิบาย configuration options
- [ ] เพิ่ม troubleshooting section
- [ ] Review โดย team members

---

#### 4.5 Deployment

**Pre-deployment Checklist:**
- [ ] All tests passing
- [ ] Code review completed
- [ ] Documentation complete
- [ ] Performance benchmarks acceptable
- [ ] Security review passed
- [ ] Backup plan ready
- [ ] Monitoring setup
- [ ] Rollback plan prepared

**Deployment Steps:**

1. **Staging Deployment**
   - [ ] Deploy to staging environment
   - [ ] Run smoke tests
   - [ ] Test with real Slack workspace (test)
   - [ ] Monitor for 24 hours

2. **Canary Deployment**
   - [ ] Deploy to 10% of production traffic
   - [ ] Monitor metrics closely
   - [ ] Collect user feedback
   - [ ] Verify cost reduction

3. **Full Production Deployment**
   - [ ] Deploy to 100% of production
   - [ ] Monitor for 48 hours
   - [ ] Collect metrics
   - [ ] Verify all features working

**Post-deployment:**
- [ ] Send announcement to users
- [ ] Monitor error rates
- [ ] Track cost metrics
- [ ] Collect user feedback
- [ ] Plan iteration improvements

---

## 🔧 Configuration Options

### Environment Variables

เพิ่ม optional env vars สำหรับ sub-agents:

```bash
# Enable/disable sub-agents globally
ENABLE_SUBAGENTS=true

# Override default model for agents
SUBAGENT_DEFAULT_MODEL=sonnet  # or haiku

# Enable metrics tracking
ENABLE_AGENT_METRICS=true

# Classification confidence threshold
CLASSIFICATION_THRESHOLD=0.7
```

---

## 📊 Success Metrics

### KPIs to Track

1. **Cost Reduction**
   - Target: 40-50% reduction in API costs
   - Measure: Monthly API usage comparison

2. **Quality Improvement**
   - Target: 30% increase in user satisfaction
   - Measure: Feedback surveys, resolution rate

3. **Performance**
   - Target: < 10% increase in response time
   - Measure: Average response time metrics

4. **Accuracy**
   - Target: >= 85% task classification accuracy
   - Measure: Manual review of classifications

5. **Adoption**
   - Target: 80% of tasks use appropriate agents
   - Measure: Agent activation rate

---

## 🐛 Known Issues & Limitations

### Current Limitations

1. **Task Classification**
   - Might misclassify ambiguous requests
   - Mitigation: Improve patterns over time with ML

2. **Multi-language Support**
   - Thai detection might miss romanized Thai
   - Mitigation: Add more language patterns

3. **Cost Visibility**
   - Users don't see cost per request
   - Mitigation: Add optional cost reporting

### Future Improvements

1. **Machine Learning Classification**
   - Use ML model instead of regex patterns
   - Train on real usage data

2. **Custom Agents**
   - Allow users to create custom agents
   - Per-channel agent configuration

3. **Agent Learning**
   - Agents learn from feedback
   - Improve over time

4. **Multi-agent Collaboration**
   - Agents can consult each other
   - More sophisticated workflows

---

## 🔐 Security Considerations

### Security Checklist

- [ ] Validate all agent configurations
- [ ] Sanitize user inputs before classification
- [ ] Limit agent permissions appropriately
- [ ] Log all agent activations
- [ ] Monitor for abuse patterns
- [ ] Rate limit agent usage if needed
- [ ] Review security scanner agent for false positives

### Privacy

- [ ] Don't log sensitive data in metrics
- [ ] Respect user privacy in task classification
- [ ] Clear session data appropriately
- [ ] Follow GDPR guidelines if applicable

---

## 📞 Support & Maintenance

### Maintenance Tasks

**Weekly:**
- [ ] Review classification accuracy
- [ ] Check error logs
- [ ] Monitor cost metrics

**Monthly:**
- [ ] Review agent performance
- [ ] Update agent prompts if needed
- [ ] Analyze usage patterns
- [ ] Generate metrics report

**Quarterly:**
- [ ] Major agent improvements
- [ ] Add new agents if needed
- [ ] User survey and feedback
- [ ] Cost optimization review

### Escalation Path

1. **Level 1:** Check logs and documentation
2. **Level 2:** Review SUBAGENTS_GUIDE.md
3. **Level 3:** Check GitHub issues
4. **Level 4:** Contact development team

---

## 📚 References

- [Claude Agent SDK Documentation](https://docs.anthropic.com/claude-agent-sdk)
- [Sub-Agents Guide](./SUBAGENTS_GUIDE.md)
- [Architecture Document](./ARCHITECTURE.md)
- [Context7 MCP Documentation](https://context7.com)

---

## ✅ Sign-off Checklist

### Development Team
- [ ] Code complete and reviewed
- [ ] Tests passing (>= 80% coverage)
- [ ] Documentation complete
- [ ] Performance benchmarks met

### Product Team
- [ ] User guide reviewed
- [ ] Use cases validated
- [ ] Success metrics defined
- [ ] Go-to-market plan ready

### DevOps Team
- [ ] Deployment plan approved
- [ ] Monitoring setup complete
- [ ] Rollback plan tested
- [ ] Production ready

---

**เวอร์ชัน:** 1.0.0
**สถานะ:** Draft
**อัพเดทล่าสุด:** 2025-01-17
**ผู้รับผิดชอบ:** Development Team
**Reviewers:** Product Team, DevOps Team

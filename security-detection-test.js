// Security Detection Test for BotSelector
// Tests the exact SecurityAuditor code to verify Security Bot selection

// Mock vscode module
const mockVscode = {
  window: {
    showInformationMessage: () => {},
    showErrorMessage: () => {}
  },
  workspace: {
    getConfiguration: () => ({ get: () => true })
  }
};

// Mock AgentRegistry
class MockAgentRegistry {
  constructor() {
    this.agents = new Map();
    this.loadMockAgents();
  }

  loadMockAgents() {
    // Load agents with lowercase keys to match botSelector implementation
    this.agents.set('e', {
      id: 'e',
      name: 'Engineering Bot',
      fullName: 'Engineering Bot',
      emoji: '🧰',
      description: 'Handles general engineering tasks'
    });
    
    this.agents.set('securitybot', {
      id: 'securitybot', 
      name: 'Security Bot',
      fullName: 'Security Bot',
      emoji: '🔒',
      description: 'Handles security-related code review'
    });
    
    this.agents.set('t', {
      id: 't',
      name: 'Tester Bot', 
      fullName: 'Tester Bot',
      emoji: '🧪',
      description: 'Handles testing tasks'
    });
    
    this.agents.set('a', {
      id: 'a',
      name: 'Architect Bot',
      fullName: 'Architect Bot', 
      emoji: '🧠',
      description: 'Handles architecture tasks'
    });
  }

  getAgent(id) {
    return this.agents.get(id);
  }

  getAllAgents() {
    return Array.from(this.agents.values());
  }
}

// Import BotSelector (assuming it's compiled)
let BotSelector;
try {
  // Try to require the compiled version
  const extension = require('./dist/extension.js');
  BotSelector = extension.BotSelector;
} catch (error) {
  console.error('Error loading BotSelector:', error.message);
  process.exit(1);
}

// Test scenarios
const testScenarios = [
  {
    name: 'SecurityAuditor Class - Should select Security Bot',
    context: {
      selectedCode: `class SecurityAuditor:
    """Comprehensive security audit logging."""
    
    def __init__(self):
        self.audit_log: List[SecurityEvent] = []
        self._lock = asyncio.Lock()
    
    async def log_event(self, event: SecurityEvent) -> None:
        """Log security event for audit purposes."""
        async with self._lock:
            self.audit_log.append(event)
            
            # Keep only last 10000 events
            if len(self.audit_log) > 10000:
                self.audit_log = self.audit_log[-10000:]
            
            # Log to file/system
            logging.warning(f"Security Event: {event.event_type}")`,
      filePath: 'security_auditor.py',
      language: 'python',
      lineNumbers: { start: 1, end: 15 },
      surroundingCode: 'class SecurityAuditor...',
      imports: [],
      dependencies: {}
    },
    expectedBot: 'securitybot',
    expectedReason: 'security'
  },
  {
    name: 'Security Event Logging - Should select Security Bot',
    context: {
      selectedCode: `async def log_security_event(event: SecurityEvent):
    """Log security event for audit purposes."""
    async with security_lock:
        audit_log.append(event)
        logging.warning(f"Security Event: {event.event_type}")`,
      filePath: 'security_logger.py',
      language: 'python',
      lineNumbers: { start: 1, end: 5 },
      surroundingCode: 'async def log_security_event...',
      imports: [],
      dependencies: {}
    },
    expectedBot: 'securitybot',
    expectedReason: 'security'
  },
  {
    name: 'Regular Python Code - Should select Engineering Bot',
    context: {
      selectedCode: `def calculate_total(items):
    """Calculate total price of items."""
    total = 0
    for item in items:
        total += item.price
    return total`,
      filePath: 'calculator.py',
      language: 'python',
      lineNumbers: { start: 1, end: 6 },
      surroundingCode: 'def calculate_total...',
      imports: [],
      dependencies: {}
    },
    expectedBot: 'e',
    expectedReason: 'engineering'
  }
];

// Run tests
function runSecurityTests() {
  console.log('🔒 SECURITY DETECTION TEST SUITE');
  console.log('=====================================\n');

  const registry = new MockAgentRegistry();
  const botSelector = new BotSelector(registry, true); // Enable debug mode

  let passed = 0;
  let failed = 0;

  testScenarios.forEach((scenario, index) => {
    console.log(`Test ${index + 1}: ${scenario.name}`);
    console.log('-------------------------------------');

    try {
      const result = botSelector.selectOptimalBot(scenario.context, true);
      
      if (result && result.botId === scenario.expectedBot) {
        console.log(`✅ PASSED: Selected ${result.botId} (${result.reasoning})`);
        console.log(`   Confidence: ${result.confidence}/10`);
        passed++;
      } else {
        console.log(`❌ FAILED: Expected ${scenario.expectedBot}, got ${result ? result.botId : 'null'}`);
        console.log(`   Reasoning: ${result ? result.reasoning : 'No result'}`);
        failed++;
      }
    } catch (error) {
      console.log(`❌ ERROR: ${error.message}`);
      failed++;
    }

    console.log('');
  });

  console.log('=====================================');
  console.log(`RESULTS: ${passed} passed, ${failed} failed`);
  
  if (failed === 0) {
    console.log('🎉 ALL SECURITY TESTS PASSED!');
  } else {
    console.log('⚠️  Some tests failed - security detection needs more work');
  }

  return failed === 0;
}

// Run the tests
if (require.main === module) {
  runSecurityTests();
}

module.exports = { runSecurityTests, testScenarios };

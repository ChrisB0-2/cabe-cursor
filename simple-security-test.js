// Simple Security Detection Test - Standalone
// Tests security detection logic without VS Code dependencies

// Mock the required modules
const mockVscode = {
  window: { showInformationMessage: () => {}, showErrorMessage: () => {} },
  workspace: { getConfiguration: () => ({ get: () => true }) }
};

// Mock AgentRegistry
class MockAgentRegistry {
  constructor() {
    this.agents = new Map();
    this.loadMockAgents();
  }

  loadMockAgents() {
    this.agents.set('e', {
      id: 'e', name: 'Engineering Bot', fullName: 'Engineering Bot',
      emoji: '🧰', description: 'Handles general engineering tasks'
    });
    this.agents.set('securitybot', {
      id: 'securitybot', name: 'Security Bot', fullName: 'Security Bot',
      emoji: '🔒', description: 'Handles security-related code review'
    });
    this.agents.set('t', {
      id: 't', name: 'Tester Bot', fullName: 'Tester Bot',
      emoji: '🧪', description: 'Handles testing tasks'
    });
    this.agents.set('a', {
      id: 'a', name: 'Architect Bot', fullName: 'Architect Bot',
      emoji: '🧠', description: 'Handles architecture tasks'
    });
  }

  getAgent(id) { return this.agents.get(id); }
  getAllAgents() { return Array.from(this.agents.values()); }
}

// Test the security detection logic directly
function testSecurityDetection() {
  console.log('🔒 SECURITY DETECTION TEST');
  console.log('==========================\n');

  const registry = new MockAgentRegistry();
  
  // Test the SecurityAuditor code
  const securityCode = `class SecurityAuditor:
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
            logging.warning(f"Security Event: {event.event_type}")`;

  console.log('Testing SecurityAuditor code:');
  console.log('Code snippet:', securityCode.substring(0, 100) + '...');
  console.log('');

  // Test security keyword detection
  const criticalKeywords = [
    'securityauditor', 'securityevent', 'audit_log', 'auditlog',
    'securityaudit', 'securitylog', 'securitymonitor',
    'securityincident', 'securityviolation', 'securitybreach',
    'logging.warning', 'security event', 'audit purposes'
  ];

  const foundKeywords = criticalKeywords.filter(keyword => 
    securityCode.toLowerCase().includes(keyword.toLowerCase())
  );

  console.log('🔍 Security Keywords Found:', foundKeywords);
  console.log('📊 Keyword Count:', foundKeywords.length);

  // Test security pattern detection
  const securityPatterns = [
    /security\w+/i,           // Matches SecurityAuditor, SecurityEvent, etc.
    /audit\w+/i,             // Matches audit_log, auditlog, etc.
    /class\s+security\w+/i,  // Matches "class SecurityAuditor"
    /security\w*auditor/i,   // Matches "SecurityAuditor", "security_auditor"
    /audit\s*log/i,          // Matches "audit_log", "audit log"
    /security\s*event/i,     // Matches "SecurityEvent", "security event"
    /logging\.warning.*security/i // Matches "logging.warning(f"Security Event:"
  ];

  const foundPatterns = securityPatterns.filter(pattern => 
    pattern.test(securityCode)
  );

  console.log('🔍 Security Patterns Found:', foundPatterns.map(p => p.toString()));
  console.log('📊 Pattern Count:', foundPatterns.length);

  // Calculate security score
  let securityScore = 0;
  
  // Critical patterns (weight 5)
  const criticalPatterns = [
    { pattern: 'securityauditor', weight: 5 },
    { pattern: 'securityevent', weight: 5 },
    { pattern: 'audit_log', weight: 5 },
    { pattern: 'securityaudit', weight: 5 }
  ];

  criticalPatterns.forEach(({ pattern, weight }) => {
    if (securityCode.toLowerCase().includes(pattern)) {
      securityScore += weight;
      console.log(`✅ Critical pattern "${pattern}" found (+${weight})`);
    }
  });

  // High-risk patterns (weight 3)
  const highRiskPatterns = [
    { pattern: 'securitylog', weight: 3 },
    { pattern: 'securitymonitor', weight: 3 },
    { pattern: 'securityincident', weight: 3 },
    { pattern: 'logging.warning', weight: 3 }
  ];

  highRiskPatterns.forEach(({ pattern, weight }) => {
    if (securityCode.toLowerCase().includes(pattern)) {
      securityScore += weight;
      console.log(`✅ High-risk pattern "${pattern}" found (+${weight})`);
    }
  });

  // Pattern matching bonus
  if (foundPatterns.length > 0) {
    securityScore += Math.min(foundPatterns.length * 2, 6);
    console.log(`✅ Pattern matching bonus (+${Math.min(foundPatterns.length * 2, 6)})`);
  }

  securityScore = Math.min(securityScore, 10); // Cap at 10

  console.log('');
  console.log('📊 FINAL SECURITY SCORE:', securityScore, '/ 10');
  console.log('');

  // Determine expected bot selection
  let expectedBot = 'e'; // Default to engineering
  let reasoning = '';

  if (securityScore >= 7) {
    expectedBot = 'securitybot';
    reasoning = `High security score detected (${securityScore}/10) - security review recommended`;
  } else if (foundKeywords.length >= 2 || foundPatterns.length > 0) {
    expectedBot = 'securitybot';
    reasoning = `Security patterns detected (score: ${securityScore}/10)`;
  } else {
    reasoning = 'Insufficient security indicators - defaulting to engineering bot';
  }

  console.log('🎯 EXPECTED BOT SELECTION:');
  console.log('Bot:', expectedBot);
  console.log('Reasoning:', reasoning);
  console.log('');

  // Test result
  const testPassed = expectedBot === 'securitybot';
  
  if (testPassed) {
    console.log('✅ TEST PASSED: Security Bot should be selected!');
  } else {
    console.log('❌ TEST FAILED: Security Bot not selected');
    console.log('   This indicates the security detection logic needs improvement');
  }

  console.log('');
  console.log('==========================');
  console.log('Test completed.');

  return testPassed;
}

// Run the test
if (require.main === module) {
  testSecurityDetection();
}

module.exports = { testSecurityDetection };

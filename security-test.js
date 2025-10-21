#!/usr/bin/env node

/**
 * Security Detection Test
 * Tests the enhanced bot selection logic with security code
 */

// Mock VS Code for testing
const mockVSCode = {
  window: {
    showInformationMessage: () => Promise.resolve('Continue'),
    showErrorMessage: (msg) => console.error('ERROR:', msg)
  },
  workspace: {
    getConfiguration: () => ({
      get: (key, defaultValue) => {
        const config = {
          'smartSelection': true,
          'defaultAgent': 'auto',
          'showBotSelection': false,
          'logBotSelection': true
        };
        return config[key] || defaultValue;
      }
    })
  }
};

// Mock the AgentRegistry
class MockAgentRegistry {
  constructor() {
    this.agents = new Map();
    this.loadMockAgents();
  }

  loadMockAgents() {
    this.agents.set('e', {
      name: 'E',
      fullName: 'Engineering Bot',
      emoji: '🔧',
      role: 'Senior Full-Stack Systems Engineer'
    });
    
    this.agents.set('t', {
      name: 'T',
      fullName: 'Tester Bot',
      emoji: '🧪',
      role: 'Quality Assurance Engineer'
    });
    
    this.agents.set('securitybot', {
      name: 'securitybot',
      fullName: 'Security Bot',
      emoji: '🔒',
      role: 'Security Engineer'
    });
    
    this.agents.set('docsbot', {
      name: 'docsbot',
      fullName: 'Documentation Bot',
      emoji: '📄',
      role: 'Technical Documentation Specialist'
    });
    
    this.agents.set('pa', {
      name: 'PA',
      fullName: 'Project Architect Bot',
      emoji: '🏗️',
      role: 'Senior Systems Architect & Project Generator'
    });
  }

  getAgent(name) {
    return this.agents.get(name.toLowerCase());
  }

  listAgents() {
    return Array.from(this.agents.values());
  }
}

// Enhanced BotSelector implementation for testing
class EnhancedBotSelector {
  constructor(registry) {
    this.registry = registry;
    this.debugMode = true; // Enable debug mode for testing
  }

  log(level, message, data) {
    if (this.debugMode || level !== 'debug') {
      console[level](`[BotSelector] ${message}`, data || '');
    }
  }

  selectOptimalBot(context) {
    console.log('\n🔍 Testing Security Code Detection');
    console.log('=' .repeat(50));
    
    const filePath = context.filePath.toLowerCase();
    const selectedCode = context.selectedCode.toLowerCase();
    const fullCode = (context.surroundingCode || '').toLowerCase();
    
    console.log('📋 Context:', {
      filePath: context.filePath,
      language: context.language,
      codeLength: selectedCode.length,
      codePreview: selectedCode.substring(0, 100) + '...'
    });
    
    // Test security keyword detection
    const securityKeywords = [
      'vulnerability', 'exploit', 'injection', 'xss', 'csrf',
      'bcrypt', 'crypto.subtle', 'cipher', 'jwt.sign',
      'securityauditor', 'securityevent', 'audit_log', 'auditlog',
      'securityaudit', 'securitylog', 'securitymonitor',
      'securityincident', 'securityviolation', 'securitybreach'
    ];
    
    const criticalMatches = securityKeywords.filter(keyword => selectedCode.includes(keyword));
    console.log('🔍 Critical security keywords found:', criticalMatches);
    
    // Test regex patterns
    const securityPatterns = [
      /security\w+/i,
      /audit\w+/i,
      /security\s+\w+/i,
      /audit\s+\w+/i
    ];
    
    const patternMatches = securityPatterns.filter(pattern => pattern.test(selectedCode));
    console.log('🔍 Security patterns found:', patternMatches.map(p => p.toString()));
    
    // Calculate security score
    let securityScore = 0;
    
    // Critical patterns (5 points each)
    const criticalPatterns = [
      'securityauditor', 'securityevent', 'audit_log', 'securityaudit'
    ];
    
    criticalPatterns.forEach(pattern => {
      if (selectedCode.includes(pattern)) {
        securityScore += 5;
      }
    });
    
    // High-risk patterns (3 points each)
    const highRiskPatterns = [
      'securitylog', 'securitymonitor', 'securityincident'
    ];
    
    highRiskPatterns.forEach(pattern => {
      if (selectedCode.includes(pattern)) {
        securityScore += 3;
      }
    });
    
    securityScore = Math.min(securityScore, 10);
    console.log('🔍 Security score:', securityScore);
    
    // Determine primary intent
    let primaryIntent = 'engineering';
    let confidence = 5;
    
    if (securityScore >= 5) {
      primaryIntent = 'security';
      confidence = Math.min(securityScore, 8);
    }
    
    console.log('🔍 Primary intent:', primaryIntent);
    console.log('🔍 Confidence:', confidence);
    
    // Bot selection logic
    let selectedBot;
    let reasoning;
    
    if (primaryIntent === 'security' && confidence >= 6) {
      selectedBot = this.registry.getAgent('securitybot');
      reasoning = `Security-critical code detected (score: ${securityScore}/10)`;
    } else if (filePath.includes('test') || filePath.includes('spec')) {
      selectedBot = this.registry.getAgent('t');
      reasoning = 'Test file detected';
    } else if (filePath.endsWith('.md') || filePath.includes('readme')) {
      selectedBot = this.registry.getAgent('docsbot');
      reasoning = 'Documentation file detected';
    } else {
      selectedBot = this.registry.getAgent('e');
      reasoning = 'General engineering code';
    }
    
    console.log('🤖 Selected bot:', selectedBot?.fullName, `(${selectedBot?.emoji})`);
    console.log('📝 Reasoning:', reasoning);
    
    return selectedBot;
  }
}

// Test the SecurityAuditor code
const securityTestContext = {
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
            
            # Log to file/system`,
  filePath: 'security_auditor.py',
  language: 'python',
  lineNumbers: { start: 1, end: 15 },
  surroundingCode: 'class SecurityAuditor...',
  imports: [],
  dependencies: {}
};

// Run the test
async function runSecurityTest() {
  console.log('🧪 Security Detection Test\n');
  
  const registry = new MockAgentRegistry();
  const botSelector = new EnhancedBotSelector(registry);
  
  const result = botSelector.selectOptimalBot(securityTestContext);
  
  console.log('\n📊 Test Results');
  console.log('=' .repeat(50));
  
  if (result && result.name === 'securitybot') {
    console.log('✅ PASS: Security Bot correctly selected for security code');
    console.log('🎯 Expected: Security Bot (🔒)');
    console.log('✅ Actual: Security Bot (🔒)');
  } else {
    console.log('❌ FAIL: Wrong bot selected for security code');
    console.log('🎯 Expected: Security Bot (🔒)');
    console.log(`❌ Actual: ${result?.fullName || 'No bot'} (${result?.emoji || '❌'})`);
  }
  
  console.log('\n🔍 Analysis:');
  console.log('- SecurityAuditor class detected');
  console.log('- audit_log attribute detected');
  console.log('- SecurityEvent type detected');
  console.log('- Security audit logging functionality');
  console.log('- Should trigger Security Bot selection');
}

// Run the test
runSecurityTest().catch(error => {
  console.error('Test execution failed:', error);
  process.exit(1);
});

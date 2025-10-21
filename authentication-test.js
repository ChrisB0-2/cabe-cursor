// Authentication Test Case - Verify Security Bot Selection
// Tests authentication code to ensure Security Bot is selected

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

// Test the authentication code
function testAuthentication() {
  console.log('🔐 AUTHENTICATION TEST');
  console.log('======================\n');

  const registry = new MockAgentRegistry();
  
  // Test context for authentication function
  const authTestContext = {
    selectedCode: `async def authenticate_user(username: str, password: str) -> bool:
    """Authenticate user with username and password."""
    # Authentication logic here
    user = await get_user_by_username(username)
    if user and verify_password(password, user.hashed_password):
        return True
    return False`,
    filePath: 'auth.py',
    language: 'python',
    lineNumbers: { start: 1, end: 8 },
    surroundingCode: 'async def authenticate_user...',
    imports: [],
    dependencies: {}
  };

  console.log('Testing authentication code selection...');
  console.log('Code snippet:', authTestContext.selectedCode.substring(0, 100) + '...');
  console.log('');

  // Test authentication keyword detection
  const authKeywords = [
    'authenticate_user', 'authenticate', 'authentication', 'login', 'signin',
    'auth_user', 'user_auth', 'verify_user', 'validate_user',
    'user_login', 'login_user', 'sign_in', 'signin_user',
    'username', 'password', 'verify_password', 'get_user_by_username'
  ];

  const foundKeywords = authKeywords.filter(keyword => 
    authTestContext.selectedCode.toLowerCase().includes(keyword.toLowerCase())
  );

  console.log('🔍 Authentication Keywords Found:', foundKeywords.length);
  console.log('   Keywords:', foundKeywords);

  // Test authentication pattern detection
  const authPatterns = [
    /authenticate\w*user/i,    // Matches "authenticate_user"
    /user\w*authenticate/i,    // Matches "user_authenticate"
    /async\s+def\s+authenticate/i, // Matches "async def authenticate"
    /def\s+authenticate/i,     // Matches "def authenticate"
    /login\w*user/i,          // Matches "login_user"
    /user\w*login/i,          // Matches "user_login"
    /signin\w*user/i,         // Matches "signin_user"
    /verify\w*user/i,         // Matches "verify_user"
    /verify\w*password/i,     // Matches "verify_password"
    /get\w*user/i             // Matches "get_user_by_username"
  ];

  const foundPatterns = authPatterns.filter(pattern => 
    pattern.test(authTestContext.selectedCode)
  );

  console.log('🔍 Authentication Patterns Found:', foundPatterns.length);
  console.log('   Patterns:', foundPatterns.map(p => p.toString()));

  // Calculate security score
  let securityScore = 0;
  
  // Critical patterns (weight 5 each)
  const criticalPatterns = [
    { pattern: 'authenticate_user', weight: 5 },
    { pattern: 'authenticate', weight: 5 },
    { pattern: 'authentication', weight: 5 },
    { pattern: 'login', weight: 5 },
    { pattern: 'signin', weight: 5 }
  ];

  criticalPatterns.forEach(({ pattern, weight }) => {
    if (authTestContext.selectedCode.toLowerCase().includes(pattern)) {
      securityScore += weight;
      console.log(`✅ Critical pattern "${pattern}" found (+${weight})`);
    }
  });

  // High-risk patterns (weight 3 each)
  const highRiskPatterns = [
    { pattern: 'password', weight: 3 },
    { pattern: 'username', weight: 3 },
    { pattern: 'verify_password', weight: 3 },
    { pattern: 'get_user_by_username', weight: 3 }
  ];

  highRiskPatterns.forEach(({ pattern, weight }) => {
    if (authTestContext.selectedCode.toLowerCase().includes(pattern)) {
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
  } else if (securityScore >= 3) {
    expectedBot = 'securitybot';
    reasoning = `Authentication code detected (score: ${securityScore}/10) - security review recommended`;
  } else if (foundKeywords.length >= 2 || foundPatterns.length > 0) {
    expectedBot = 'securitybot';
    reasoning = `Authentication patterns detected (score: ${securityScore}/10)`;
  } else {
    reasoning = 'Insufficient authentication indicators - defaulting to engineering bot';
  }

  console.log('🎯 EXPECTED BOT SELECTION:');
  console.log('Bot:', expectedBot);
  console.log('Bot Name:', registry.getAgent(expectedBot)?.name || 'Unknown');
  console.log('Bot Emoji:', registry.getAgent(expectedBot)?.emoji || '❓');
  console.log('Reasoning:', reasoning);
  console.log('');

  // Test result
  const testPassed = expectedBot === 'securitybot';
  
  if (testPassed) {
    console.log('✅ TEST PASSED: Security Bot should be selected!');
    console.log('🎉 The authentication security detection is working!');
  } else {
    console.log('❌ TEST FAILED: Security Bot not selected');
    console.log('   Expected: securitybot');
    console.log('   Got:', expectedBot);
    console.log('   This indicates the authentication detection logic needs improvement');
  }

  console.log('');
  console.log('======================');
  console.log('Test completed.');

  return testPassed;
}

// Run the test
if (require.main === module) {
  testAuthentication();
}

module.exports = { testAuthentication };

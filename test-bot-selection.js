#!/usr/bin/env node

/**
 * Bot Selection Test Script
 * Tests the smart bot selection logic with various scenarios
 */

const fs = require('fs');
const path = require('path');

// Mock the VS Code modules for testing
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
    // Mock agents based on our YAML templates - using lowercase keys to match implementation
    this.agents.set('e', {
      name: 'E',
      fullName: 'Engineering Bot',
      emoji: '🔧',
      role: 'Senior Full-Stack Systems Engineer'
    });
    
    this.agents.set('pa', {
      name: 'PA',
      fullName: 'Project Architect Bot',
      emoji: '🏗️',
      role: 'Senior Systems Architect & Project Generator'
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
  }

  getAgent(name) {
    return this.agents.get(name.toLowerCase());
  }

  listAgents() {
    return Array.from(this.agents.values());
  }
}

// Import our BotSelector from compiled version
const { BotSelector } = require('./dist/extension.js');

// Test scenarios
const testScenarios = [
  {
    name: 'Test File Scenario',
    file: 'test-scenarios/test-file.test.js',
    expectedBot: 'T',
    description: 'Test file should select Tester Bot'
  },
  {
    name: 'Security Code Scenario',
    file: 'test-scenarios/security-code.js',
    expectedBot: 'securitybot',
    description: 'Security-sensitive code should select Security Bot'
  },
  {
    name: 'Documentation File Scenario',
    file: 'test-scenarios/README.md',
    expectedBot: 'docsbot',
    description: 'Documentation file should select Documentation Bot'
  },
  {
    name: 'Regular Code Scenario',
    file: 'test-scenarios/regular-code.js',
    expectedBot: 'E',
    description: 'Regular code should select Engineering Bot'
  },
  {
    name: 'API Endpoint Scenario',
    file: 'test-scenarios/api-endpoint.js',
    expectedBot: 'E',
    description: 'API code should select Engineering Bot'
  }
];

// Mock context creation function
function createMockContext(filePath, selectedCode) {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const language = path.extname(filePath).slice(1) || 'javascript';
  
  return {
    selectedCode: selectedCode || fileContent,
    filePath: filePath,
    language: language,
    lineNumbers: { start: 1, end: 10 },
    surroundingCode: fileContent,
    imports: extractImports(fileContent, language),
    dependencies: {},
    projectStructure: 'test-project',
    workspacePath: process.cwd()
  };
}

// Simple import extraction for testing
function extractImports(code, language) {
  const imports = [];
  if (language === 'js' || language === 'javascript') {
    const pattern = /(?:import\s+(?:.+?\s+from\s+)?['"]([^'"]+)['"])|(?:require\(\s*['"]([^'"]+)['"]\s*\))/gm;
    let match;
    while ((match = pattern.exec(code)) !== null) {
      const mod = match[1] || match[2];
      if (mod) imports.push(mod);
    }
  }
  return Array.from(new Set(imports));
}

// Run tests
async function runTests() {
  console.log('🧪 Testing Bot Selection Logic\n');
  console.log('=' .repeat(50));
  
  const registry = new MockAgentRegistry();
  const botSelector = new BotSelector(registry, true); // Enable debug mode
  
  let passedTests = 0;
  let totalTests = testScenarios.length;
  
  for (const scenario of testScenarios) {
    console.log(`\n📋 ${scenario.name}`);
    console.log(`📁 File: ${scenario.file}`);
    console.log(`🎯 Expected: ${scenario.expectedBot}`);
    console.log(`📝 Description: ${scenario.description}`);
    
    try {
      // Create mock context
      const context = createMockContext(scenario.file);
      
      // Test bot selection
      const selectedBot = botSelector.selectOptimalBot(context);
      
      if (selectedBot) {
        const actualBot = selectedBot.name;
        const isCorrect = actualBot === scenario.expectedBot;
        
        console.log(`🤖 Selected: ${selectedBot.fullName} (${selectedBot.emoji})`);
        console.log(`✅ Result: ${isCorrect ? 'PASS' : 'FAIL'}`);
        
        if (isCorrect) {
          passedTests++;
        } else {
          console.log(`❌ Expected ${scenario.expectedBot}, got ${actualBot}`);
        }
      } else {
        console.log(`❌ No bot selected`);
      }
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
    
    console.log('-'.repeat(30));
  }
  
  // Summary
  console.log(`\n📊 Test Results Summary`);
  console.log('=' .repeat(50));
  console.log(`✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
  console.log(`📈 Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);
  
  if (passedTests === totalTests) {
    console.log(`\n🎉 All tests passed! Bot selection logic is working correctly.`);
    process.exit(0);
  } else {
    console.log(`\n⚠️  Some tests failed. Please review the bot selection logic.`);
    process.exit(1);
  }
}

// Run the tests
runTests().catch(error => {
  console.error('Test execution failed:', error);
  process.exit(1);
});






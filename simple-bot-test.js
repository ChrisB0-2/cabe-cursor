#!/usr/bin/env node

/**
 * Simple Bot Selection Test
 * Tests the core bot selection logic without VS Code dependencies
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

// Simple BotSelector implementation for testing
class SimpleBotSelector {
  constructor(registry) {
    this.registry = registry;
  }

  selectOptimalBot(context) {
    const filePath = context.filePath.toLowerCase();
    const selectedCode = context.selectedCode.toLowerCase();
    
    // Simple logic for testing
    if (context.filePath === 'project-ideation') {
      return this.registry.getAgent('pa');
    }
    
    if (filePath.includes('test') || filePath.includes('spec')) {
      return this.registry.getAgent('t');
    }
    
    if (filePath.endsWith('.md') || filePath.includes('readme')) {
      return this.registry.getAgent('docsbot');
    }
    
    if (selectedCode.includes('bcrypt') || selectedCode.includes('jwt') || selectedCode.includes('password')) {
      return this.registry.getAgent('securitybot');
    }
    
    return this.registry.getAgent('e');
  }
}

// Test scenarios
const testScenarios = [
  {
    name: 'Test File Scenario',
    context: {
      selectedCode: 'describe("test", () => {});',
      filePath: 'test-file.test.js',
      language: 'javascript'
    },
    expectedBot: 'T',
    description: 'Test file should select Tester Bot'
  },
  {
    name: 'Security Code Scenario',
    context: {
      selectedCode: 'const bcrypt = require("bcrypt"); const jwt = require("jsonwebtoken");',
      filePath: 'auth.js',
      language: 'javascript'
    },
    expectedBot: 'securitybot',
    description: 'Security-sensitive code should select Security Bot'
  },
  {
    name: 'Documentation File Scenario',
    context: {
      selectedCode: '# Documentation\n\nThis is a README file.',
      filePath: 'README.md',
      language: 'markdown'
    },
    expectedBot: 'docsbot',
    description: 'Documentation file should select Documentation Bot'
  },
  {
    name: 'Regular Code Scenario',
    context: {
      selectedCode: 'function calculateTotal(items) { return items.reduce((sum, item) => sum + item.price, 0); }',
      filePath: 'utils.js',
      language: 'javascript'
    },
    expectedBot: 'E',
    description: 'Regular code should select Engineering Bot'
  },
  {
    name: 'New Project Scenario',
    context: {
      selectedCode: '',
      filePath: 'project-ideation',
      language: 'project-specification'
    },
    expectedBot: 'PA',
    description: 'New project should select Project Architect Bot'
  }
];

// Run tests
async function runTests() {
  console.log('🧪 Testing Simple Bot Selection Logic\n');
  console.log('=' .repeat(50));
  
  const registry = new MockAgentRegistry();
  const botSelector = new SimpleBotSelector(registry);
  
  let passedTests = 0;
  let totalTests = testScenarios.length;
  
  for (const scenario of testScenarios) {
    console.log(`\n📋 ${scenario.name}`);
    console.log(`📁 File: ${scenario.context.filePath}`);
    console.log(`🎯 Expected: ${scenario.expectedBot}`);
    console.log(`📝 Description: ${scenario.description}`);
    
    try {
      // Test bot selection
      const selectedBot = botSelector.selectOptimalBot(scenario.context);
      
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

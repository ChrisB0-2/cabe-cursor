import * as vscode from 'vscode';
import { AgentRegistry } from './agents/registry';
import { reviewCode } from './commands/reviewCode';
import { generateProject } from './commands/generateProject';
import { ChatManager } from './chat/chatManager';

let chatManager: ChatManager;

export function activate(context: vscode.ExtensionContext) {
  console.log('🧠 CABE for Cursor Extension Activated');

  // Initialize core components
  const registry = new AgentRegistry(context.extensionPath);
  
  // Initialize chat manager for Cursor AI integration
  chatManager = new ChatManager(registry);

  // Get agent information early for status bar
  const agents = registry.listAgents();
  const agentCount = agents.length;
  const botNames = registry.getAgentNames();

  // Show welcome message on first install
  const hasShownWelcome = context.globalState.get('cabe.hasShownWelcome', false);
  if (!hasShownWelcome) {
    showWelcomeMessage(context);
  }

  // Register Review Code command
  context.subscriptions.push(
    vscode.commands.registerCommand('cabe.reviewCode', () => 
      reviewCode(registry, chatManager)
    )
  );

  // Register Generate Project command
  context.subscriptions.push(
    vscode.commands.registerCommand('cabe.generateProject', () => 
      generateProject(registry, chatManager)
    )
  );

  // Add status bar item with enhanced information
  const statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  
  // Update status bar text based on configuration
  const updateStatusBar = () => {
    const config = vscode.workspace.getConfiguration('cabe');
    const smartSelectionEnabled = config.get<boolean>('smartSelection', true);
    const defaultAgent = config.get<string>('defaultAgent', 'auto');
    
    if (smartSelectionEnabled && defaultAgent === 'auto') {
      statusBarItem.text = '$(hubot) CABE Smart';
      statusBarItem.tooltip = `CABE: Smart Bot Selection Enabled (${agentCount} bots) - Click to review code`;
    } else {
      statusBarItem.text = '$(hubot) CABE';
      statusBarItem.tooltip = `CABE: Context-Aware Bot Engine (${agentCount} bots) - Click to review code`;
    }
  };
  
  updateStatusBar();
  statusBarItem.command = 'cabe.reviewCode';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);
  
  // Listen for configuration changes to update status bar
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('cabe')) {
        updateStatusBar();
      }
    })
  );

  // Cleanup on deactivation
  context.subscriptions.push({
    dispose: () => {
      chatManager?.dispose();
    }
  });

  // Enhanced bot information logging
  console.log(`✅ CABE for Cursor loaded with ${agentCount} agent(s)`);
  console.log(`🤖 Available bots: ${botNames.join(', ')}`);
  
  // Log bot details
  agents.forEach(agent => {
    console.log(`   ${agent.emoji} ${agent.fullName} (${agent.name}) - ${agent.role}`);
  });
  
  // Check configuration
  const config = vscode.workspace.getConfiguration('cabe');
  const smartSelectionEnabled = config.get<boolean>('smartSelection', true);
  const defaultAgent = config.get<string>('defaultAgent', 'auto');
  const cursorIntegration = config.get<string>('cursorIntegration', 'native');
  
  console.log(`⚙️ Configuration:`);
  console.log(`   Smart Selection: ${smartSelectionEnabled ? 'Enabled' : 'Disabled'}`);
  console.log(`   Default Agent: ${defaultAgent}`);
  console.log(`   Cursor Integration: ${cursorIntegration}`);
  
  if (agentCount === 0) {
    vscode.window.showWarningMessage(
      '⚠️ CABE: No agents found. Please check your installation.'
    );
  } else if (agentCount < 3) {
    console.log(`⚠️ Only ${agentCount} bot(s) loaded. Consider adding more specialized bots for better coverage.`);
  } else {
    console.log(`🎉 CABE ready with ${agentCount} specialized bots for smart code analysis in Cursor!`);
  }
}

export function deactivate() {
  chatManager?.dispose();
  console.log('🧠 CABE for Cursor Extension Deactivated');
}

async function showWelcomeMessage(context: vscode.ExtensionContext) {
  const action = await vscode.window.showInformationMessage(
    '🧠 Welcome to CABE for Cursor! Stop shipping prototype code. Build production-ready systems with Cursor AI agents.\n\n' +
    '✨ NEW: Smart Bot Selection automatically chooses the best AI agent for your code!\n\n' +
    '• Select code + Right-click → Review existing code (auto-selects optimal bot)\n' +
    '• No selection + Right-click → Generate new project\n' +
    '• Native integration with Cursor AI chat\n' +
    '• Test files → Tester Bot 🧪\n' +
    '• Security code → Security Bot 🔒\n' +
    '• Documentation → Docs Bot 📄\n' +
    '• Regular code → Engineering Bot 🔧',
    'Learn More',
    'Configure Settings',
    'Dismiss'
  );

  if (action === 'Learn More') {
    vscode.env.openExternal(
      vscode.Uri.parse('https://github.com/yourusername/cabe-vscode#quick-start')
    );
  } else if (action === 'Configure Settings') {
    vscode.commands.executeCommand('workbench.action.openSettings', 'cabe');
  }

  await context.globalState.update('cabe.hasShownWelcome', true);
}

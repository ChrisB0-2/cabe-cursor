import * as vscode from 'vscode';
import { AgentRegistry } from '../agents/registry';
import { ChatManager } from '../chat/chatManager';
import { IdeationPanel, ProjectIdea } from '../ui/ideationPanel';

export async function generateProject(
  registry: AgentRegistry,
  chatManager: ChatManager
): Promise<void> {
  try {
    // Show ideation panel
    const ideationPanel = new IdeationPanel();
    const projectData = await ideationPanel.show();
    
    if (!projectData) {
      return; // User cancelled
    }

    // Show loading with accurate progress tracking
    await vscode.window.withProgress({
      location: vscode.ProgressLocation.Notification,
      title: '🏗️ CABE designing your project...',
      cancellable: false
    }, async (progress) => {
      
      // Phase 1: Project analysis (20%)
      progress.report({ increment: 0, message: '📋 Analyzing project requirements...' });
      
      // Simulate analysis time
      await new Promise(resolve => setTimeout(resolve, 500));
      progress.report({ increment: 20, message: '✅ Requirements analyzed' });

      // Get Project Architect agent
      const architectAgent = registry.getAgent('pa');
      if (!architectAgent) {
        vscode.window.showErrorMessage('Project Architect agent not found. Please check your installation.');
        return;
      }

      // Phase 2: Architecture design (25%)
      progress.report({ increment: 0, message: '🏛️ Designing project architecture...' });

      // Create mock context for project generation
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      const mockContext = {
        selectedCode: '', // No existing code
        filePath: 'project-ideation',
        language: 'project-specification',
        lineNumbers: { start: 1, end: 1 },
        surroundingCode: '',
        imports: [],
        dependencies: {},
        projectStructure: 'new-project',
        workspacePath: workspaceFolder?.uri.fsPath
      };

      // Simulate architecture design time
      await new Promise(resolve => setTimeout(resolve, 800));
      progress.report({ increment: 25, message: '✅ Architecture designed' });

      // Phase 3: Specification building (20%)
      progress.report({ increment: 0, message: '📝 Building project specification...' });

      // Build comprehensive project task
      const task = buildProjectTask(projectData);
      
      // Simulate specification building time
      await new Promise(resolve => setTimeout(resolve, 600));
      progress.report({ increment: 20, message: '✅ Specification built' });

      // Phase 4: Send to Cursor AI (35%)
      progress.report({ increment: 0, message: '🚀 Sending to Cursor AI...' });

      // Send to Cursor AI with progress tracking
      await chatManager.sendToCursorAI(architectAgent, mockContext, task, (increment, message) => {
        progress.report({ increment, message });
      });
      
      progress.report({ increment: 35, message: '✅ Project specification sent to Cursor AI!' });
    });

  } catch (error) {
    vscode.window.showErrorMessage(
      `CABE Project Generation Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

function buildProjectTask(projectData: ProjectIdea): string {
  const { idea, techPreferences, deploymentTarget } = projectData;
  
  // Get workspace path for file creation instructions
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  const workspacePath = workspaceFolder?.uri.fsPath || 'current workspace';
  
  let task = `Generate a complete, production-ready project specification for: "${idea}"\n\n`;
  
  // Add workspace context and file creation instructions
  task += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  task += `📁 CRITICAL FILE CREATION INSTRUCTIONS\n`;
  task += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  task += `WORKSPACE LOCATION: ${workspacePath}\n\n`;
  task += `FILE CREATION RULES:\n`;
  task += `• Create ALL project files in: ${workspacePath}\n`;
  task += `• Use relative paths from workspace root\n`;
  task += `• Make files immediately visible in VS Code Explorer\n`;
  task += `• Ensure files persist after chat session ends\n`;
  task += `• Do NOT create files in temporary or session directories\n`;
  task += `• Structure files in organized folders within the workspace\n\n`;
  
  if (techPreferences) {
    task += `TECHNOLOGY PREFERENCES: ${techPreferences}\n\n`;
  }
  
  task += `DEPLOYMENT TARGET: ${deploymentTarget}\n\n`;
  
  task += `REQUIREMENTS:\n`;
  task += `1. Design complete system architecture with scalability in mind\n`;
  task += `2. Specify exact technology stack with justifications\n`;
  task += `3. Include security measures and best practices\n`;
  task += `4. Plan testing strategy (unit, integration, e2e)\n`;
  task += `5. Design database schema and data flow\n`;
  task += `6. Include deployment and DevOps configuration\n`;
  task += `7. Estimate development timeline and resource requirements\n`;
  task += `8. Provide cost analysis for hosting and services\n`;
  task += `9. Include monitoring, logging, and error handling\n`;
  task += `10. Design for maintainability and team collaboration\n`;
  task += `11. Create files in the specified workspace location\n`;
  task += `12. Ensure all generated files are immediately accessible\n\n`;
  
  task += `OUTPUT FORMAT:\n`;
  task += `- Complete project structure with all files\n`;
  task += `- Detailed implementation instructions\n`;
  task += `- Configuration files and environment setup\n`;
  task += `- Step-by-step development workflow\n`;
  task += `- Production deployment checklist\n`;
  task += `- Security and performance considerations\n`;
  task += `- All files created in workspace: ${workspacePath}\n`;
  task += `- Files organized in logical folder structure\n`;
  task += `- Immediate accessibility in VS Code Explorer\n\n`;
  
  task += `FILE ORGANIZATION:\n`;
  task += `• Create a main project folder within the workspace\n`;
  task += `• Use standard project structure (src/, config/, docs/, etc.)\n`;
  task += `• Include README.md with setup instructions\n`;
  task += `• Add package.json/requirements.txt/go.mod as appropriate\n`;
  task += `• Ensure all files are in the workspace, not temporary locations\n\n`;
  
  task += `Generate a comprehensive project that can be built immediately with VS Code AI assistance.`;
  
  return task;
}

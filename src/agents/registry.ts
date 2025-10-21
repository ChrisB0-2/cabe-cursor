import * as yaml from 'js-yaml';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

export interface AgentConfig {
  name: string;
  fullName: string;
  role: string;
  emoji: string;
  mission: string;
  logicCore: string[];
  thinkingFrameworks: string[];
  constraints: string[];
  activationProtocol: string;
  contextNeeds: {
    projectStructure?: boolean;
    dependencies?: boolean;
    environmentVars?: boolean;
    recentErrors?: boolean;
    importedModules?: boolean;
  };
}

export class AgentRegistry {
  private agents: Map<string, AgentConfig> = new Map();
  private templatesPath: string;

  constructor(extensionPath: string) {
    this.templatesPath = path.join(__dirname, 'agents', 'templates');
    this.loadAgents();
  }

  private loadAgents(): void {
    try {
      if (!fs.existsSync(this.templatesPath)) {
        console.warn(`Templates path does not exist: ${this.templatesPath}`);
        return;
      }

      const files = fs.readdirSync(this.templatesPath);
      
      for (const file of files) {
        if (file.endsWith('.yaml') || file.endsWith('.yml')) {
          try {
            const filePath = path.join(this.templatesPath, file);
            const content = fs.readFileSync(filePath, 'utf8');
            const agent = yaml.load(content) as AgentConfig;
            
            this.agents.set(agent.name.toLowerCase(), agent);
            console.log(`✅ Loaded agent: ${agent.fullName}`);
          } catch (error) {
            console.error(`Failed to load agent from ${file}:`, error);
          }
        }
      }
    } catch (error) {
      vscode.window.showErrorMessage(`Failed to load agents: ${error}`);
    }
  }

  getAgent(name: string): AgentConfig | undefined {
    return this.agents.get(name.toLowerCase());
  }

  listAgents(): AgentConfig[] {
    return Array.from(this.agents.values());
  }

  getAgentNames(): string[] {
    return Array.from(this.agents.keys());
  }
}






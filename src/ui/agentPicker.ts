import * as vscode from 'vscode';
import { AgentConfig } from '../agents/registry';

export async function showAgentPicker(
  agents: AgentConfig[]
): Promise<AgentConfig | undefined> {
  interface AgentQuickPickItem extends vscode.QuickPickItem {
    agent: AgentConfig;
  }

  const items: AgentQuickPickItem[] = agents.map(agent => ({
    label: `${agent.emoji} ${agent.fullName}`,
    description: agent.role,
    detail: agent.mission,
    agent: agent
  }));

  const selected = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select a CABE agent',
    matchOnDescription: true,
    matchOnDetail: true
  });

  return selected?.agent;
}






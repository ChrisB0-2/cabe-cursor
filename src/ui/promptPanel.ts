import * as vscode from 'vscode';

export class PromptPanel {
  private panel: vscode.WebviewPanel | undefined;

  async show(prompt: string, agentName: string): Promise<void> {
    // Create or reveal panel
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
    } else {
      this.panel = vscode.window.createWebviewPanel(
        'cabePrompt',
        `🧠 CABE: ${agentName}`,
        vscode.ViewColumn.Active,
        {
          enableScripts: true,
          retainContextWhenHidden: true
        }
      );

      this.panel.onDidDispose(() => {
        this.panel = undefined;
      });
    }

    // Set HTML content
    this.panel.webview.html = this.getHtmlContent(prompt, agentName);

    // Handle messages from webview
    this.panel.webview.onDidReceiveMessage(async (message) => {
      switch (message.command) {
        case 'sendToVSCode':
          await this.sendToVSCodeAgent(prompt);
          this.panel?.dispose();
          break;
        case 'copyToClipboard':
          await vscode.env.clipboard.writeText(prompt);
          vscode.window.showInformationMessage('✅ CABE prompt copied to clipboard!');
          break;
        case 'close':
          this.panel?.dispose();
          break;
      }
    });
  }

  private async sendToVSCodeAgent(prompt: string): Promise<void> {
    try {
      // Show progress with clear messaging
      await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: '🧠 CABE: Preparing prompt...',
        cancellable: false
      }, async (progress) => {
        
        progress.report({ increment: 50, message: 'Copying prompt to clipboard...' });
        
        // Copy prompt to clipboard
        await vscode.env.clipboard.writeText(prompt);
        
        progress.report({ increment: 50, message: 'Opening VS Code AI chat...' });
        
        // Try to open chat for user convenience
        const chatCommands = [
          'workbench.action.chat.open',
          'workbench.panel.chat.view.copilot.focus',
          'workbench.view.chat'
        ];
        
        let chatOpened = false;
        for (const command of chatCommands) {
          try {
            await vscode.commands.executeCommand(command);
            console.log(`✅ Chat opened with command: ${command}`);
            chatOpened = true;
            break;
          } catch (error) {
            console.log(`❌ Command failed: ${command}`, error);
          }
        }
        
        // Always show the clipboard instructions
        this.showClipboardInstructions(chatOpened);
      });

    } catch (error) {
      console.error('Failed to prepare prompt:', error);
      // Fallback to clipboard
      await vscode.env.clipboard.writeText(prompt);
      this.showClipboardInstructions(false);
    }
  }


  private showClipboardInstructions(chatOpened: boolean): void {
    const message = chatOpened 
      ? '✅ CABE prompt copied to clipboard!\n\n' +
        '📋 Quick steps:\n' +
        '1. Click in the chat input field (bottom of chat panel)\n' +
        '2. Press Ctrl+V (or Cmd+V on Mac) to paste\n' +
        '3. Press Enter to submit\n\n' +
        '💡 The chat should already be open for you!'
      : '✅ CABE prompt copied to clipboard!\n\n' +
        '📋 Quick steps:\n' +
        '1. Open VS Code AI chat (Ctrl+Shift+L or Cmd+Shift+L)\n' +
        '2. Click in the chat input field\n' +
        '3. Press Ctrl+V (or Cmd+V on Mac) to paste\n' +
        '4. Press Enter to submit';

    vscode.window.showInformationMessage(
      message,
      'Got it!',
      'Copy Again',
      'Open Chat'
    ).then(selection => {
      if (selection === 'Copy Again') {
        vscode.env.clipboard.readText().then(currentText => {
          if (currentText) {
            vscode.window.showInformationMessage('✅ Prompt copied again!');
          }
        });
      } else if (selection === 'Open Chat') {
        vscode.commands.executeCommand('workbench.action.chat.open');
      }
    });
  }


  private getHtmlContent(prompt: string, agentName: string): string {
    const escapedPrompt = this.escapeHtml(prompt);
    const tokenCount = this.estimateTokens(prompt);
    const isLongPrompt = tokenCount > 2000;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CABE Prompt</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    
    body {
      font-family: var(--vscode-font-family);
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    
    .header {
      padding: 16px 20px;
      background: var(--vscode-titleBar-activeBackground);
      border-bottom: 1px solid var(--vscode-panel-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .header h1 {
      font-size: 16px;
      font-weight: 600;
      margin: 0;
    }
    
    .token-count {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
      background: var(--vscode-badge-background);
      color: var(--vscode-badge-foreground);
      padding: 2px 8px;
      border-radius: 10px;
    }
    
    .token-count.warning {
      background: var(--vscode-inputValidation-warningBackground);
      color: var(--vscode-inputValidation-warningForeground);
    }
    
    .content {
      flex: 1;
      padding: 20px;
      overflow-y: auto;
      font-size: 13px;
      line-height: 1.6;
    }
    
    .prompt-content {
      background: var(--vscode-textBlockQuote-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 6px;
      padding: 16px;
      white-space: pre-wrap;
      font-family: var(--vscode-editor-font-family);
      font-size: 12px;
      max-height: 60vh;
      overflow-y: auto;
    }
    
    .actions {
      padding: 16px 20px;
      border-top: 1px solid var(--vscode-panel-border);
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      background: var(--vscode-editor-background);
    }
    
    button {
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 500;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.15s;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    
    .btn-primary {
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    
    .btn-primary:hover {
      background: var(--vscode-button-hoverBackground);
    }
    
    .btn-secondary {
      background: transparent;
      color: var(--vscode-button-foreground);
      border: 1px solid var(--vscode-button-border);
    }
    
    .btn-secondary:hover {
      background: var(--vscode-button-secondaryHoverBackground);
    }
    
    .info-box {
      margin: 16px 0;
      padding: 12px;
      background: var(--vscode-textBlockQuote-background);
      border-left: 3px solid var(--vscode-textLink-foreground);
      border-radius: 4px;
      font-size: 12px;
    }
    
    .info-box strong {
      color: var(--vscode-textLink-foreground);
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <h1>🧠 CABE: ${agentName}</h1>
      <span class="token-count ${isLongPrompt ? 'warning' : ''}">
        ${tokenCount.toLocaleString()} tokens
      </span>
    </div>
  </div>
  
  <div class="content">
    <div class="info-box">
      <strong>Ready to send!</strong> This CABE prompt will be sent to VS Code AI chat for analysis.
    </div>
    
    <div class="prompt-content">${escapedPrompt}</div>
  </div>
  
  <div class="actions">
    <button class="btn-secondary" onclick="copyToClipboard()">
      <span>📋</span>
      <span>Copy</span>
    </button>
    <button class="btn-primary" onclick="sendToVSCode()">
      <span>🚀</span>
      <span>Send to AI Chat</span>
    </button>
  </div>
  
  <script>
    const vscode = acquireVsCodeApi();
    
    function sendToVSCode() {
      vscode.postMessage({ command: 'sendToVSCode' });
    }
    
    function copyToClipboard() {
      vscode.postMessage({ command: 'copyToClipboard' });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        sendToVSCode();
      }
      if (e.key === 'Escape') {
        vscode.postMessage({ command: 'close' });
      }
    });
  </script>
</body>
</html>`;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters for English text
    return Math.ceil(text.length / 4);
  }
}
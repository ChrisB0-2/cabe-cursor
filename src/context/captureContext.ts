// ...existing code...
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export interface CapturedContext {
  selectedCode: string;
  filePath: string;
  language: string;
  lineNumbers: {
    start: number;
    end: number;
  };
  surroundingCode?: string;
  imports: string[];
  dependencies: Record<string, string>;
  projectStructure?: string;
  workspacePath?: string;
}

export async function captureContext(): Promise<CapturedContext | null> {
  const editor = vscode.window.activeTextEditor;
  
  if (!editor) {
    vscode.window.showWarningMessage('No active editor found');
    return null;
  }

  if (editor.selection.isEmpty) {
    vscode.window.showWarningMessage('Please select code to analyze');
    return null;
  }

  const selection = editor.selection;
  const document = editor.document;

  // 1. Selected code
  const selectedCode = document.getText(selection);

  // 2. File info
  const filePath = document.uri.fsPath;
  const language = document.languageId;

  // 3. Line numbers
  const lineNumbers = {
    start: selection.start.line + 1,
    end: selection.end.line + 1
  };

  // 4. Surrounding context (20 lines before/after)
  const startLine = Math.max(0, selection.start.line - 20);
  const endLine = Math.min(document.lineCount - 1, selection.end.line + 20);
  const surroundingCode = document.getText(
    new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).range.end.character)
  );

  // 5. Extract imports
  const imports = extractImports(document.getText(), language);

  // 6. Get dependencies
  const dependencies = await getDependencies();

  // 7. Get workspace path
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  const workspacePath = workspaceFolder?.uri.fsPath;
  
  // Log workspace detection for debugging
  if (workspacePath) {
    console.log(`📁 Workspace detected: ${workspacePath}`);
  } else {
    console.log('⚠️ No workspace folder detected - files may be created in temporary location');
  }

  return {
    selectedCode,
    filePath,
    language,
    lineNumbers,
    surroundingCode,
    imports,
    dependencies,
    workspacePath
  };
}

function extractImports(code: string, language: string): string[] {
  const imports: string[] = [];
  const lang = (language || '').toLowerCase();

  // JS/TS family (including react variants)
  if (['javascript', 'typescript', 'javascriptreact', 'typescriptreact', 'jsx', 'tsx'].includes(lang)) {
    const pattern = /(?:import\s+(?:.+?\s+from\s+)?['"]([^'"]+)['"])|(?:require\(\s*['"]([^'"]+)['"]\s*\))/gm;
    let match;
    while ((match = pattern.exec(code)) !== null) {
      const mod = match[1] || match[2];
      if (mod) {
        imports.push(mod);
      }
    }
    return Array.from(new Set(imports));
  }

  // Python
  if (lang === 'python') {
    const fromPattern = /^from\s+([^\s]+)\s+import\s+/gm;
    const importPattern = /^import\s+(.+)$/gm;
    let match;
    while ((match = fromPattern.exec(code)) !== null) {
      imports.push(match[1]);
    }
    while ((match = importPattern.exec(code)) !== null) {
      const groups = match[1].split(',');
      for (const g of groups) {
        const name = g.trim().split(/\s+as\s+/)[0].trim();
        if (name) {
          imports.push(name);
        }
      }
    }
    return Array.from(new Set(imports));
  }

  // Go (single-line and import blocks)
  if (lang === 'go') {
    const single = /import\s+["']([^"']+)["']/g;
    let match;
    while ((match = single.exec(code)) !== null) {
      imports.push(match[1]);
    }
    const block = /import\s*\(([\s\S]*?)\)/g;
    while ((match = block.exec(code)) !== null) {
      const inner = match[1];
      const lines = inner.split(/\r?\n/);
      for (const l of lines) {
        const m = l.match(/["']([^"']+)["']/);
        if (m) {
          imports.push(m[1]);
        }
      }
    }
    return Array.from(new Set(imports));
  }

  // Rust
  if (lang === 'rust') {
    const pattern = /use\s+([^;]+);/gm;
    let match;
    while ((match = pattern.exec(code)) !== null) {
      imports.push(match[1].trim());
    }
    return Array.from(new Set(imports));
  }

  // Java
  if (lang === 'java') {
    const pattern = /import\s+([^;]+);/gm;
    let match;
    while ((match = pattern.exec(code)) !== null) {
      imports.push(match[1].trim());
    }
    return Array.from(new Set(imports));
  }

  return imports;
}

async function getDependencies(): Promise<Record<string, string>> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders) {
    return {};
  }

  const rootPath = workspaceFolders[0].uri.fsPath;
  
  // Try package.json (Node.js)
  const packageJsonPath = path.join(rootPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      return {
        ...packageJson.dependencies,
        ...packageJson.devDependencies
      };
    } catch (error) {
      console.error('Error parsing package.json:', error);
    }
  }

  // Try requirements.txt (Python)
  const requirementsPath = path.join(rootPath, 'requirements.txt');
  if (fs.existsSync(requirementsPath)) {
    try {
      const content = fs.readFileSync(requirementsPath, 'utf8');
      const deps: Record<string, string> = {};
      content.split('\n').forEach(line => {
        const match = line.match(/^([^=><\s]+)([=><]+)(.+)$/);
        if (match) {
          deps[match[1]] = match[3];
        }
      });
      return deps;
    } catch (error) {
      console.error('Error parsing requirements.txt:', error);
    }
  }

  // Try go.mod (Go)
  const goModPath = path.join(rootPath, 'go.mod');
  if (fs.existsSync(goModPath)) {
    try {
      const content = fs.readFileSync(goModPath, 'utf8');
      const deps: Record<string, string> = {};
      const matches = content.matchAll(/require\s+([^\s]+)\s+([^\s]+)/g);
      for (const match of matches) {
        deps[match[1]] = match[2];
      }
      return deps;
    } catch (error) {
      console.error('Error parsing go.mod:', error);
    }
  }

  return {};
}
// ...existing code...
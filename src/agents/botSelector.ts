import { AgentRegistry, AgentConfig } from './registry';
import { CapturedContext } from '../context/captureContext';

export interface BotSelectionContext {
  hasSelection: boolean;
  fileType: string;
  language: string;
  filePath: string;
  selectedCode: string;
  imports: string[];
  isNewFile: boolean;
  isTestFile: boolean;
  containsSecurityKeywords: boolean;
  isDocumentation: boolean;
  isConfigurationFile: boolean;
  isBuildFile: boolean;
  hasDatabaseCode: boolean;
  hasAPICode: boolean;
  hasAuthenticationCode: boolean;
  // Enhanced analysis
  securityScore: number;
  complexityScore: number;
  detectedPatterns: string[];
  hasVulnerablePatterns: boolean;
  // New confidence metrics
  confidenceScore: number;
  primaryIntent: string;
  secondaryIntent: string | null;
  contextClarity: number;
}

export interface BotSelectionResult {
  botId: string;
  confidence: number;
  reasoning: string;
  fallbackBots: string[];
}

export class BotSelector {
  private registry: AgentRegistry;
  private debugMode: boolean = false;
  private metrics: {
    totalSelections: number;
    successfulSelections: number;
    fallbackUsage: number;
    averageConfidence: number;
    selectionTimes: number[];
  } = {
    totalSelections: 0,
    successfulSelections: 0,
    fallbackUsage: 0,
    averageConfidence: 0,
    selectionTimes: []
  };
  
  // Weighted scoring system for better decision accuracy
  private readonly WEIGHTS = {
    SECURITY: {
      VULNERABLE_PATTERNS: 10,
      HIGH_SECURITY_SCORE: 7,
      AUTH_CODE: 5,
      DATABASE_WITH_SECURITY: 4,
      MEDIUM_SECURITY: 3
    },
    TESTING: {
      TEST_FILE: 10,
      TEST_PATTERNS: 7,
      SPEC_FILE: 10
    },
    DOCUMENTATION: {
      DOC_FILE: 10,
      README: 8,
      MARKDOWN: 6
    },
    ENGINEERING: {
      HIGH_COMPLEXITY: 6,
      API_CODE: 5,
      DATABASE_CODE: 4,
      BUILD_CONFIG: 7,
      GENERAL_CODE: 3
    },
    ARCHITECT: {
      NEW_PROJECT: 10,
      PROJECT_IDEATION: 10
    }
  };

  constructor(registry: AgentRegistry, debugMode: boolean = false) {
    this.registry = registry;
    this.debugMode = debugMode;
  }

  /**
   * Enhanced bot selection with confidence scoring and fallback chains
   */
  selectOptimalBot(context: CapturedContext, returnResult: boolean = false): AgentConfig | BotSelectionResult | null {
    const startTime = Date.now();
    this.metrics.totalSelections++;
    
    try {
    const selectionContext = this.analyzeContext(context);
      const result = this.getBotWithConfidence(selectionContext);
    
    console.log(`🔍 Enhanced bot selection analysis:`, {
      fileType: selectionContext.fileType,
      language: selectionContext.language,
        primaryIntent: selectionContext.primaryIntent,
        secondaryIntent: selectionContext.secondaryIntent,
      securityScore: selectionContext.securityScore,
      complexityScore: selectionContext.complexityScore,
        confidenceScore: result.confidence,
        selectedBot: result.botId,
        reasoning: result.reasoning,
        fallbackChain: result.fallbackBots
      });
      
      // Debug logging for bot ID validation
      console.log('Available bots:', this.registry.listAgents().map(b => b.name));
      console.log('Requested bot ID:', result.botId);
      
      const agent = this.registry.getAgent(result.botId);
      if (!agent) {
        console.warn(`⚠️ Bot ${result.botId} not found, using fallback`);
        this.metrics.fallbackUsage++;
        const fallbackAgent = this.selectFallback(result.fallbackBots);
        this.updateMetrics(startTime, result.confidence, !!fallbackAgent);
        return returnResult ? { ...result, botId: fallbackAgent?.name || 'unknown' } : fallbackAgent;
      }
      this.metrics.successfulSelections++;
      this.updateMetrics(startTime, result.confidence, true);
      return returnResult ? result : agent;
    } catch (error) {
      console.error('❌ Bot selection failed:', error);
      const defaultBot = this.getDefaultBot();
      this.updateMetrics(startTime, 0, !!defaultBot);
      return returnResult ? { 
        botId: defaultBot?.name || 'unknown', 
        confidence: 0, 
        reasoning: 'Error occurred, using default bot', 
        fallbackBots: [] 
      } : defaultBot;
    }
  }

  /**
   * Backward compatibility method for simple bot selection
   */
  selectBot(context: CapturedContext): AgentConfig | null {
    return this.selectOptimalBot(context, false) as AgentConfig | null;
  }

  /**
   * Enhanced context analysis with confidence and intent detection
   */
  private analyzeContext(context: CapturedContext): BotSelectionContext {
    const filePath = context.filePath.toLowerCase();
    const selectedCode = context.selectedCode.toLowerCase();
    const fullCode = (context.surroundingCode || '').toLowerCase();
    
    const baseContext = {
      hasSelection: context.selectedCode.length > 0,
      fileType: this.getFileType(context.filePath),
      language: context.language,
      filePath: context.filePath,
      selectedCode: context.selectedCode,
      imports: context.imports,
      isNewFile: context.filePath === 'project-ideation',
      isTestFile: this.isTestFile(filePath),
      containsSecurityKeywords: this.containsSecurityKeywords(selectedCode, fullCode),
      isDocumentation: this.isDocumentation(filePath),
      isConfigurationFile: this.isConfigurationFile(filePath),
      isBuildFile: this.isBuildFile(filePath),
      hasDatabaseCode: this.hasDatabaseCode(selectedCode, fullCode, context.imports),
      hasAPICode: this.hasAPICode(selectedCode, fullCode, context.imports),
      hasAuthenticationCode: this.hasAuthenticationCode(selectedCode, fullCode, context.imports),
      securityScore: this.calculateSecurityScore(selectedCode, fullCode, context.imports),
      complexityScore: this.calculateComplexityScore(selectedCode, fullCode),
      detectedPatterns: this.detectCodePatterns(selectedCode, fullCode, context.imports),
      hasVulnerablePatterns: this.hasVulnerablePatterns(selectedCode, fullCode),
      confidenceScore: 0,
      primaryIntent: '',
      secondaryIntent: null,
      contextClarity: 0
    };

    // Calculate intent and confidence
    const intentAnalysis = this.analyzeIntent(baseContext, selectedCode, fullCode);
    
    return {
      ...baseContext,
      ...intentAnalysis
    };
  }

  /**
   * Analyze primary and secondary intent with confidence scoring
   */
  private analyzeIntent(
    context: Omit<BotSelectionContext, 'confidenceScore' | 'primaryIntent' | 'secondaryIntent' | 'contextClarity'>,
    selectedCode: string,
    fullCode: string
  ): { confidenceScore: number; primaryIntent: string; secondaryIntent: string | null; contextClarity: number } {
    const intents: Map<string, number> = new Map();
    
    // Calculate weighted scores for each intent
    if (context.isNewFile) {
      intents.set('architecture', this.WEIGHTS.ARCHITECT.NEW_PROJECT);
    }

    if (context.isTestFile && context.securityScore < 5) {  // Only if low security score
      intents.set('testing', this.WEIGHTS.TESTING.TEST_FILE);
    }
    
    if (context.isDocumentation) {
      intents.set('documentation', this.WEIGHTS.DOCUMENTATION.DOC_FILE);
    }
    
    if (context.hasVulnerablePatterns) {
      intents.set('security', this.WEIGHTS.SECURITY.VULNERABLE_PATTERNS);
    }
    if (context.securityScore >= 7) {
      intents.set('security', this.WEIGHTS.SECURITY.HIGH_SECURITY_SCORE);
    } else if (context.securityScore >= 4 && context.hasAuthenticationCode) {
      intents.set('security', this.WEIGHTS.SECURITY.AUTH_CODE);
    } else if (context.hasDatabaseCode && context.securityScore >= 3) {
      intents.set('security', this.WEIGHTS.SECURITY.DATABASE_WITH_SECURITY);
    } else if (context.securityScore >= 3) {
      intents.set('security', this.WEIGHTS.SECURITY.MEDIUM_SECURITY);
    } else if (context.hasAuthenticationCode && context.securityScore >= 2) {
      intents.set('security', this.WEIGHTS.SECURITY.AUTH_CODE);
    }
    
    // Security intent should override testing intent
    if (intents.has('security') && intents.has('testing')) {
      const securityWeight = intents.get('security') || 0;
      const testingWeight = intents.get('testing') || 0;
      
      if (securityWeight >= testingWeight) {
        intents.delete('testing');  // Remove testing intent
        this.log('debug', 'Security intent overriding testing intent', {
          securityWeight,
          testingWeight
        });
      }
    }

    // Engineering intent should override testing intent
    if (intents.has('engineering') && intents.has('testing')) {
      const engineeringWeight = intents.get('engineering') || 0;
      const testingWeight = intents.get('testing') || 0;
      
      if (engineeringWeight >= testingWeight) {
        intents.delete('testing');  // Remove testing intent
        this.log('debug', 'Engineering intent overriding testing intent', {
          engineeringWeight,
          testingWeight
        });
      }
    }

    // Debug logging for intent conflicts
    this.log('debug', 'Intent conflict analysis:', {
      hasSecurityIntent: intents.has('security'),
      hasTestingIntent: intents.has('testing'),
      securityWeight: intents.get('security'),
      testingWeight: intents.get('testing'),
      isTestFile: context.isTestFile,
      securityScore: context.securityScore,
      finalIntents: Array.from(intents.entries())
    });

    // Add debug logging for authentication detection
    this.log('debug', 'Authentication detection:', {
      hasAuthenticationCode: context.hasAuthenticationCode,
      authenticationKeywords: context.selectedCode.toLowerCase().includes('authenticate') ? 'found' : 'not found',
      authenticationPatterns: context.selectedCode.toLowerCase().includes('authenticate_user') ? 'found' : 'not found',
      securityScore: context.securityScore
    });

    // Add debug logging for engineering detection
    this.log('debug', 'Engineering detection:', {
      hasEngineeringPatterns: context.detectedPatterns.includes('engineering'),
      engineeringKeywords: context.selectedCode.toLowerCase().includes('cache') ? 'found' : 'not found',
      complexityScore: context.complexityScore,
      isTestFile: context.isTestFile
    });

    // Add debug logging for security intent analysis
    this.log('debug', 'Security intent analysis:', {
      hasVulnerablePatterns: context.hasVulnerablePatterns,
      securityScore: context.securityScore,
      securityIntentSet: intents.has('security'),
      securityIntentValue: intents.get('security'),
      allIntents: Array.from(intents.entries())
    });
    
    // Add engineering intent detection for engineering patterns
    if (context.detectedPatterns.includes('engineering') && context.complexityScore >= 4) {
      intents.set('engineering', this.WEIGHTS.ENGINEERING.HIGH_COMPLEXITY);
    }

    if (context.complexityScore >= 6 && context.hasAPICode) {
      const currentEngScore = intents.get('engineering') || 0;
      intents.set('engineering', Math.max(currentEngScore, this.WEIGHTS.ENGINEERING.HIGH_COMPLEXITY));
    }
    
    if (context.hasAPICode) {
      const currentEngScore = intents.get('engineering') || 0;
      intents.set('engineering', Math.max(currentEngScore, this.WEIGHTS.ENGINEERING.API_CODE));
    }
    
    if (context.hasDatabaseCode) {
      const currentEngScore = intents.get('engineering') || 0;
      intents.set('engineering', Math.max(currentEngScore, this.WEIGHTS.ENGINEERING.DATABASE_CODE));
    }
    
    if (context.isConfigurationFile || context.isBuildFile) {
      const currentEngScore = intents.get('engineering') || 0;
      intents.set('engineering', Math.max(currentEngScore, this.WEIGHTS.ENGINEERING.BUILD_CONFIG));
    }
    
    // If no strong signals, default to general engineering
    if (intents.size === 0) {
      intents.set('engineering', this.WEIGHTS.ENGINEERING.GENERAL_CODE);
    }
    
    // Sort by score to get primary and secondary intents
    const sortedIntents = Array.from(intents.entries()).sort((a, b) => b[1] - a[1]);
    
    const primaryIntent = sortedIntents[0]?.[0] || 'engineering';
    const primaryScore = sortedIntents[0]?.[1] || 0;
    const secondaryIntent = sortedIntents[1]?.[0] || null;
    const secondaryScore = sortedIntents[1]?.[1] || 0;
    
    // Calculate confidence based on score separation and absolute values
    const scoreSeparation = primaryScore - secondaryScore;
    const confidenceFromSeparation = Math.min(scoreSeparation / 10, 1.0); // Normalize to 0-1
    const confidenceFromAbsolute = Math.min(primaryScore / 10, 1.0); // Normalize to 0-1
    
    // Weighted average: 60% separation, 40% absolute score
    const confidenceScore = Math.min(
      (confidenceFromSeparation * 0.6 + confidenceFromAbsolute * 0.4) * 10,
      10
    );
    
    // Context clarity: how many strong signals do we have?
    const strongSignals = Array.from(intents.values()).filter(score => score >= 5).length;
    const contextClarity = Math.min(strongSignals / 3, 1.0) * 10; // Normalize to 0-10
    
    const result = {
      confidenceScore,
      primaryIntent,
      secondaryIntent,
      contextClarity
    };
    
    this.log('debug', 'Intent analysis result:', {
      intents: Array.from(intents.entries()),
      sortedIntents,
      result
    });
    
    return result;
  }

  /**
   * Enhanced bot selection with confidence scoring and reasoning
   */
  private getBotWithConfidence(context: BotSelectionContext): BotSelectionResult {
    const fallbackChain: string[] = [];
    let botId: string;
    let confidence: number = context.confidenceScore;
    let reasoning: string;

    // Add comprehensive logging for bot selection decision tree
    this.log('debug', 'Bot selection decision tree:', {
      step: 'intent-analysis',
      isTestFile: context.isTestFile,
      securityScore: context.securityScore,
      primaryIntent: context.primaryIntent,
      reasoning: 'Analyzing intent priorities'
    });

    // Add debug logging for bot selection
    this.log('debug', 'Bot selection context:', {
      securityScore: context.securityScore,
      hasVulnerablePatterns: context.hasVulnerablePatterns,
      isTestFile: context.isTestFile,
      primaryIntent: context.primaryIntent,
      secondaryIntent: context.secondaryIntent,
      confidenceScore: context.confidenceScore,
      detectedPatterns: context.detectedPatterns
    });

    // High-confidence decisions (confidence >= 7)
    if (context.primaryIntent === 'architecture' && context.confidenceScore >= 8) {
      botId = 'pa';
      reasoning = 'Project ideation or new file creation detected with high confidence';
      fallbackChain.push('e'); // Engineering bot as fallback
    }
    // Documentation with high confidence
    else if (context.primaryIntent === 'documentation' && context.confidenceScore >= 7) {
      botId = this.registry.getAgent('docsbot') ? 'docsbot' : 'e';
      reasoning = 'Documentation file detected with high confidence';
      fallbackChain.push('e'); // Engineering bot as fallback
    }
    // Testing with high confidence (only if low security score)
    else if (context.primaryIntent === 'testing' && context.confidenceScore >= 7 && context.securityScore < 5) {
      botId = this.registry.getAgent('t') ? 't' : 'e';
      reasoning = 'Test file or testing code detected with high confidence';
      fallbackChain.push('e'); // Engineering bot as fallback
    }
    // Security with high confidence or vulnerable patterns
    else if (context.primaryIntent === 'security' && (context.confidenceScore >= 4 || context.hasVulnerablePatterns || context.securityScore >= 3)) {
      botId = this.registry.getAgent('securitybot') ? 'securitybot' : 'e';
      reasoning = context.hasVulnerablePatterns 
        ? 'Vulnerable security patterns detected requiring immediate review'
        : `Security-critical code detected (score: ${context.securityScore}/10)`;
      fallbackChain.push('e'); // Engineering bot as fallback
    }
    // Medium-confidence decisions (4 <= confidence < 7)
    else if (context.primaryIntent === 'security' && context.confidenceScore >= 4) {
      botId = this.registry.getAgent('securitybot') ? 'securitybot' : 'e';
      reasoning = `Moderate security concerns detected (score: ${context.securityScore}/10)`;
      fallbackChain.push('e');
      // Reduce confidence slightly for medium-certainty security decisions
      confidence = Math.min(confidence, 6.5);
    }
    // Engineering decisions
    else if (context.primaryIntent === 'engineering') {
      botId = 'e';
      
    if (context.complexityScore >= 6 && context.hasAPICode) {
        reasoning = `High-complexity API code detected (complexity: ${context.complexityScore}/10)`;
      } else if (context.hasAPICode) {
        reasoning = 'API or backend code detected';
      } else if (context.hasDatabaseCode) {
        reasoning = 'Database code detected';
      } else if (context.isConfigurationFile || context.isBuildFile) {
        reasoning = 'Configuration or build file detected';
      } else {
        reasoning = 'General engineering code';
        // Lower confidence for generic engineering categorization
        confidence = Math.min(confidence, 5.0);
      }
      
      // Add security bot to fallback if there's any security score
      if (context.securityScore >= 2 && this.registry.getAgent('securitybot')) {
        fallbackChain.push('securitybot');
      }
    }
    // Low-confidence fallback
    else {
      botId = 'e';
      reasoning = `Ambiguous context, defaulting to engineering bot (clarity: ${context.contextClarity}/10)`;
      confidence = Math.min(confidence, 4.0);
      
      // Build comprehensive fallback chain for ambiguous cases
      if (context.securityScore >= 2 && this.registry.getAgent('securitybot')) {
        fallbackChain.push('securitybot');
      }
      if (this.registry.getAgent('t')) {
        fallbackChain.push('t');
      }
    }

    // Additional security fallback - if high security score but not detected as security intent
    if (context.securityScore >= 7 && context.primaryIntent !== 'security') {
      botId = this.registry.getAgent('securitybot') ? 'securitybot' : 'e';
      reasoning = `High security score detected (${context.securityScore}/10) - security review recommended`;
      fallbackChain.push('e');
      return {
        botId,
        confidence: Math.min(context.securityScore, 8),
        reasoning,
        fallbackBots: fallbackChain
      };
    }
    
    // Authentication fallback detection
    if (context.hasAuthenticationCode && context.securityScore >= 2 && context.primaryIntent !== 'security') {
      botId = this.registry.getAgent('securitybot') ? 'securitybot' : 'e';
      reasoning = `Authentication code detected (score: ${context.securityScore}/10) - security review recommended`;
      fallbackChain.push('e');
      return {
        botId,
        confidence: Math.min(context.securityScore * 1.2, 8),
        reasoning,
        fallbackBots: fallbackChain
      };
    }
    
    // Engineering fallback detection
    if (context.detectedPatterns.includes('engineering') && context.complexityScore >= 4 && context.primaryIntent !== 'engineering') {
      botId = this.registry.getAgent('e') ? 'e' : 'a';
      reasoning = `Engineering patterns detected (complexity: ${context.complexityScore}/10) - engineering review recommended`;
      fallbackChain.push('a');
      return {
        botId,
        confidence: Math.min(context.complexityScore * 0.8, 7),
        reasoning,
        fallbackBots: fallbackChain
      };
    }
    
    // Security pattern fallback - if security patterns detected but low confidence
    if (context.detectedPatterns.includes('security') && context.securityScore >= 5) {
      botId = this.registry.getAgent('securitybot') ? 'securitybot' : 'e';
      reasoning = `Security patterns detected (score: ${context.securityScore}/10)`;
      fallbackChain.push('e');
      return {
        botId,
        confidence: Math.min(context.securityScore * 0.8, 7),
        reasoning,
        fallbackBots: fallbackChain
      };
    }

    // Add secondary intent to reasoning if present and significantly different
    if (context.secondaryIntent && context.secondaryIntent !== context.primaryIntent) {
      reasoning += ` (secondary intent: ${context.secondaryIntent})`;
    }

    return {
      botId,
      confidence: Math.round(confidence * 10) / 10, // Round to 1 decimal
      reasoning,
      fallbackBots: fallbackChain
    };
  }

  /**
   * Select fallback bot from chain
   */
  private selectFallback(fallbackChain: string[]): AgentConfig | null {
    for (const botId of fallbackChain) {
      const bot = this.registry.getAgent(botId);
      if (bot) {
        console.log(`⚠️ Selected fallback bot: ${botId}`);
        return bot;
      }
    }
    
    // Ultimate fallback: any available bot
    const defaultBot = this.getDefaultBot();
    if (!defaultBot) {
      console.error('❌ No bots available in registry');
    }
    return defaultBot;
  }

  /**
   * Extracts file type from file path
   */
  private getFileType(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase() || '';
    return ext;
  }

  /**
   * Enhanced test file detection with confidence scoring
   */
  private isTestFile(filePath: string): boolean {
    // Stronger test indicators (higher confidence)
    const strongTestPatterns = [
      /\.test\.(js|ts|jsx|tsx|py|rb|go|java)$/i,
      /\.spec\.(js|ts|jsx|tsx|py|rb|go|java)$/i,
      /__tests__\//,
      /tests\/.*\.(js|ts|jsx|tsx|py|rb|go|java)$/i
    ];
    
    // Weaker test indicators (ultra-restrictive to avoid false positives)
    const weakTestPatterns = [
      /^.*\.test\.(js|ts|jsx|tsx|py|rb|go|java)$/i,  // Only .test. files
      /^.*\.spec\.(js|ts|jsx|tsx|py|rb|go|java)$/i,  // Only .spec. files
      /^test\//,                                      // Only test/ directory
      /^__test__\//,                                  // Only __test__/ directory
      /^tests\//,                                     // Only tests/ directory
      /^__tests__\//                                  // Only __tests__/ directory
    ];
    
    const strongMatch = strongTestPatterns.some(pattern => pattern.test(filePath));
    const weakMatch = weakTestPatterns.some(pattern => pattern.test(filePath));
    
    // Exclude security-related files from test detection
    const securityKeywords = [
      'security', 'threat', 'vulnerability', 'audit', 'detector',
      'monitor', 'incident', 'breach', 'attack', 'defense'
    ];

    const hasSecurityKeywords = securityKeywords.some(keyword => 
      filePath.toLowerCase().includes(keyword)
    );

    // If it's a security-related file, don't classify as test
    if (hasSecurityKeywords) {
      this.log('debug', `Security file detected, excluding from test classification: ${filePath}`);
      return false;
    }

    // Exclude engineering-related files from test detection
    const engineeringKeywords = [
      'cache', 'lru', 'data', 'structure', 'algorithm', 'optimization',
      'performance', 'memory', 'storage', 'queue', 'stack', 'tree',
      'hash', 'map', 'set', 'list', 'array', 'buffer', 'heap',
      'graph', 'linked', 'binary', 'avl', 'redblack', 'b-tree',
      'sorting', 'searching', 'traversal', 'recursion', 'iteration'
    ];

    const hasEngineeringKeywords = engineeringKeywords.some(keyword => 
      filePath.toLowerCase().includes(keyword)
    );

    // If it's an engineering-related file, don't classify as test
    if (hasEngineeringKeywords) {
      this.log('debug', `Engineering file detected, excluding from test classification: ${filePath}`);
      return false;
    }
    
    this.log('debug', `Test file detection for ${filePath}:`, {
      strongMatch,
      weakMatch,
      hasSecurityKeywords,
      result: strongMatch || weakMatch
    });
    
    return strongMatch || weakMatch;
  }

  /**
   * Enhanced security keyword detection with weighted scoring
   */
  private containsSecurityKeywords(selectedCode: string, fullCode: string): boolean {
    const codeToCheck = selectedCode || fullCode;
    
    // Add debug logging
    this.log('debug', 'Security keyword detection:', {
      codeToCheck: codeToCheck.substring(0, 200), // First 200 chars
      codeLength: codeToCheck.length,
      selectedCodeLength: selectedCode.length,
      fullCodeLength: fullCode.length
    });
    
    // Critical security keywords (immediate flag)
    const criticalKeywords = [
      'vulnerability', 'exploit', 'injection', 'xss', 'csrf',
      'bcrypt', 'crypto.subtle', 'cipher', 'jwt.sign',
      // Add authentication-specific keywords
      'authenticate_user', 'authenticate', 'authentication', 'login', 'signin',
      'auth_user', 'user_auth', 'verify_user', 'validate_user',
      'user_login', 'login_user', 'sign_in', 'signin_user',
      // Add Python-specific security terms
      'securityauditor', 'securityevent', 'audit_log', 'auditlog',
      'securityaudit', 'securitylog', 'securitymonitor',
      'securityincident', 'securityviolation', 'securitybreach',
      // Add more specific keywords for the SecurityAuditor case
      'logging.warning', 'security event', 'audit purposes',
      'securityauditor', 'securityevent', 'audit_log', 'auditlog',
      'securityaudit', 'securitylog', 'securitymonitor',
      'securityincident', 'securityviolation', 'securitybreach',
      'securitypolicy', 'securitycompliance', 'securityframework',
      'securityassessment', 'securityreview', 'securityscan',
      'securitytest', 'securitycheck', 'securityvalidation'
    ];
    
    // High-priority security keywords
    const highPriorityKeywords = [
      'password', 'token', 'secret', 'private key', 'api key',
      'oauth', 'authentication', 'authorization', 'session',
      // Add Python security terms
      'securitypolicy', 'securitycompliance', 'securityframework',
      'securityassessment', 'securityreview', 'securityscan',
      'securitytest', 'securitycheck', 'securityvalidation',
      'securityaudit', 'securitylog', 'securitymonitor'
    ];
    
    // Check critical first (immediate positive)
    const criticalMatches = criticalKeywords.filter(keyword => codeToCheck.includes(keyword));
    if (criticalMatches.length > 0) {
      this.log('debug', 'Critical security keywords found:', criticalMatches);
      return true;
    }
    
    // Check high-priority (need at least 2 matches)
    const highPriorityMatches = highPriorityKeywords.filter(keyword => 
      codeToCheck.includes(keyword)
    );
    
    // Check regex patterns for CamelCase/Snake_case security terms
    const hasSecurityPatterns = this.detectSecurityPatterns(codeToCheck);
    
    const result = highPriorityMatches.length >= 2 || hasSecurityPatterns;
    
    this.log('debug', 'Security keyword detection result:', {
      criticalMatches,
      highPriorityMatches,
      hasSecurityPatterns,
      result
    });
    
    return result;
  }

  /**
   * Detect security patterns using regex for CamelCase/Snake_case
   */
  private detectSecurityPatterns(codeToCheck: string): boolean {
    const securityPatterns = [
      /security\w+/i,           // Matches SecurityAuditor, SecurityEvent, etc.
      /audit\w+/i,             // Matches audit_log, auditlog, etc.
      /security\s+\w+/i,       // Matches "security event", "security log"
      /audit\s+\w+/i,          // Matches "audit log", "audit trail"
      /security\w*audit/i,     // Matches securityaudit, security_audit
      /audit\w*log/i,          // Matches auditlog, audit_log
      /security\w*event/i,     // Matches securityevent, security_event
      /security\w*monitor/i,   // Matches securitymonitor, security_monitor
      /security\w*incident/i,  // Matches securityincident, security_incident
      /security\w*violation/i, // Matches securityviolation, security_violation
      /security\w*breach/i,    // Matches securitybreach, security_breach
      /security\w*policy/i,    // Matches securitypolicy, security_policy
      /security\w*compliance/i, // Matches securitycompliance, security_compliance
      /security\w*framework/i, // Matches securityframework, security_framework
      /security\w*assessment/i, // Matches securityassessment, security_assessment
      /security\w*review/i,    // Matches securityreview, security_review
      /security\w*scan/i,      // Matches securityscan, security_scan
      /security\w*test/i,      // Matches securitytest, security_test
      /security\w*check/i,     // Matches securitycheck, security_check
      /security\w*validation/i, // Matches securityvalidation, security_validation
      // Add more specific patterns for the SecurityAuditor case
      /class\s+security\w+/i,        // Matches "class SecurityAuditor"
      /security\w*auditor/i,         // Matches "SecurityAuditor", "security_auditor"
      /audit\s*log/i,               // Matches "audit_log", "audit log"
      /security\s*event/i,          // Matches "SecurityEvent", "security event"
      /logging\.warning.*security/i // Matches "logging.warning(f"Security Event:"
    ];
    
    const matches = securityPatterns.filter(pattern => pattern.test(codeToCheck));
    
    this.log('debug', 'Security pattern detection:', {
      matches: matches.map(m => m.toString()),
      hasMatches: matches.length > 0
    });
    
    return matches.length > 0;
  }

  /**
   * Determines if the file is documentation
   */
  private isDocumentation(filePath: string): boolean {
    const docPatterns = [
      /\.md$/i, /\.rst$/i, /\.txt$/i, /readme/i,
      /docs?\//, /documentation/i, /\.adoc$/i, /\.tex$/i
    ];
    return docPatterns.some(pattern => pattern.test(filePath));
  }

  /**
   * Determines if the file is a configuration file
   */
  private isConfigurationFile(filePath: string): boolean {
    const configPatterns = [
      /\.json$/i, /\.yaml$/i, /\.yml$/i, /\.toml$/i, /\.ini$/i,
      /\.conf$/i, /\.config$/i, /\.env$/i, /\.properties$/i,
      /config\//, /\.config\./, /webpack\./, /rollup\./, /vite\./
    ];
    return configPatterns.some(pattern => pattern.test(filePath));
  }

  /**
   * Determines if the file is a build file
   */
  private isBuildFile(filePath: string): boolean {
    const buildPatterns = [
      /package\.json$/i, /requirements\.txt$/i, /go\.mod$/i,
      /cargo\.toml$/i, /pom\.xml$/i, /build\.gradle$/i,
      /makefile$/i, /dockerfile$/i, /\.dockerfile$/i,
      /cmake\.txt$/i, /meson\.build$/i
    ];
    return buildPatterns.some(pattern => pattern.test(filePath));
  }

  /**
   * Enhanced database code detection with import weighting
   */
  private hasDatabaseCode(selectedCode: string, fullCode: string, imports: string[]): boolean {
    const codeToCheck = selectedCode || fullCode;
    
    // SQL keywords (stronger signal)
    const sqlKeywords = [
      'select ', 'insert ', 'update ', 'delete ', 'create table',
      'drop table', 'alter table', 'join ', 'where ', 'group by'
    ];
    
    // ORM/database keywords (medium signal)
    const dbKeywords = [
      'query', 'migration', 'schema', 'transaction',
      'connection', 'pool', 'commit', 'rollback'
    ];

    // Database imports (strong signal)
    const dbImports = [
      'mongoose', 'sequelize', 'typeorm', 'prisma', 'knex',
      'pg', 'mysql', 'mysql2', 'sqlite3', 'mongodb', 'redis',
      'better-sqlite3', 'mssql', 'oracledb'
    ];

    const hasStrongSQLKeywords = sqlKeywords.some(keyword => 
      codeToCheck.includes(keyword)
    );
    
    const hasDBKeywords = dbKeywords.some(keyword => 
      codeToCheck.includes(keyword)
    );
    
    const hasDBImports = imports.some(imp => 
      dbImports.some(dbImp => imp.includes(dbImp))
    );
    
    // Strong SQL keywords alone are enough
    if (hasStrongSQLKeywords) return true;
    
    // DB imports + DB keywords = database code
    if (hasDBImports && hasDBKeywords) return true;
    
    // DB imports alone with enough code context
    if (hasDBImports && codeToCheck.length > 100) return true;
    
    return false;
  }

  /**
   * Enhanced API code detection with framework awareness
   */
  private hasAPICode(selectedCode: string, fullCode: string, imports: string[]): boolean {
    const codeToCheck = selectedCode || fullCode;
    
    // Strong API indicators (route definitions, controllers)
    const strongAPIPatterns = [
      /app\.(get|post|put|patch|delete|use)\s*\(/,
      /router\.(get|post|put|patch|delete)\s*\(/,
      /\.route\s*\(/,
      /@(Get|Post|Put|Patch|Delete|Controller)\(/,
      /createServer\s*\(/
    ];
    
    // Medium API indicators
    const apiKeywords = [
      'endpoint', 'middleware', 'request', 'response',
      'express', 'fastify', 'koa', 'handler', 'controller'
    ];

    // Framework imports (strong signal)
    const apiImports = [
      'express', 'fastify', 'koa', '@nestjs', 'hapi',
      'axios', 'fetch', 'node-fetch', 'got', 'superagent'
    ];

    // Strong patterns = immediate positive
    if (strongAPIPatterns.some(pattern => pattern.test(codeToCheck))) {
      return true;
    }
    
    // API imports + keywords
    const hasAPIImports = imports.some(imp => 
      apiImports.some(apiImp => imp.includes(apiImp))
    );
    
    const hasAPIKeywords = apiKeywords.some(keyword => 
      codeToCheck.includes(keyword)
    );
    
    return hasAPIImports && hasAPIKeywords;
  }

  /**
   * Enhanced authentication code detection
   */
  private hasAuthenticationCode(selectedCode: string, fullCode: string, imports: string[]): boolean {
    const codeToCheck = selectedCode || fullCode;
    
    // Critical auth patterns (high confidence)
    const criticalAuthPatterns = [
      /passport\.(authenticate|use)/,
      /jwt\.(sign|verify)/,
      /bcrypt\.(hash|compare)/,
      /argon2\.(hash|verify)/
    ];
    
    // Strong auth keywords
    const strongAuthKeywords = [
      'authenticate', 'authorize', 'login', 'logout',
      'signin', 'signout', 'register', 'signup'
    ];
    
    // Auth-related imports
    const authImports = [
      'passport', 'jsonwebtoken', 'bcrypt', 'argon2',
      'express-session', 'cookie-parser', 'passport-local',
      'passport-jwt', '@auth', 'next-auth'
    ];

    // Critical patterns = immediate positive
    if (criticalAuthPatterns.some(pattern => pattern.test(codeToCheck))) {
      return true;
    }
    
    // Strong keywords + auth imports
    const hasStrongKeywords = strongAuthKeywords.some(keyword => 
      codeToCheck.includes(keyword)
    );
    
    const hasAuthImports = imports.some(imp => 
      authImports.some(authImp => imp.includes(authImp))
    );
    
    // Need both for positive match (reduces false positives)
    return hasStrongKeywords && hasAuthImports;
  }

  /**
   * Enhanced security score with exponential weighting for critical patterns
   */
  private calculateSecurityScore(selectedCode: string, fullCode: string, imports: string[]): number {
    let score = 0;
    const codeToCheck = selectedCode || fullCode;
    
    // Add debug logging
    this.log('debug', 'Security score calculation:', {
      codeToCheck: codeToCheck.substring(0, 200),
      imports: imports,
      codeLength: codeToCheck.length
    });
    
    // Critical security patterns (5 points each, max 10)
    const criticalPatterns = [
      { pattern: 'sql injection', weight: 5 },
      { pattern: 'xss', weight: 5 },
      { pattern: 'csrf', weight: 5 },
      { pattern: 'vulnerability', weight: 5 },
      { pattern: 'exploit', weight: 5 },
      // Add authentication patterns
      { pattern: 'authenticate_user', weight: 5 },
      { pattern: 'authenticate', weight: 5 },
      { pattern: 'authentication', weight: 5 },
      { pattern: 'login', weight: 5 },
      { pattern: 'signin', weight: 5 },
      // Add Python security patterns
      { pattern: 'securityauditor', weight: 5 },
      { pattern: 'securityevent', weight: 5 },
      { pattern: 'audit_log', weight: 5 },
      { pattern: 'securityaudit', weight: 5 }
    ];
    
    // High-risk security patterns (3 points each)
    const highRiskPatterns = [
      { pattern: 'bcrypt', weight: 3 },
      { pattern: 'jwt', weight: 3 },
      { pattern: 'oauth', weight: 3 },
      { pattern: 'passport', weight: 3 },
      { pattern: 'crypto.subtle', weight: 3 },
      { pattern: 'cipher', weight: 3 },
      // Add Python security patterns
      { pattern: 'securitylog', weight: 3 },
      { pattern: 'securitymonitor', weight: 3 },
      { pattern: 'securityincident', weight: 3 }
    ];
    
    // Medium-risk security patterns (2 points each)
    const mediumRiskPatterns = [
      { pattern: 'password', weight: 2 },
      { pattern: 'token', weight: 2 },
      { pattern: 'session', weight: 2 },
      { pattern: 'hash', weight: 2 },
      { pattern: 'encrypt', weight: 2 },
      { pattern: 'secret', weight: 2 },
      // Add Python security patterns
      { pattern: 'securitypolicy', weight: 2 },
      { pattern: 'securitycompliance', weight: 2 },
      { pattern: 'securityframework', weight: 2 }
    ];
    
    // Low-risk security patterns (1 point each, max 2 total)
    const lowRiskPatterns = [
      'authentication', 'authorization', 'user', 'role',
      'permission', 'api key', 'middleware'
    ];
    
    // Score critical patterns (can exceed 10 to show extreme risk)
    criticalPatterns.forEach(({ pattern, weight }) => {
      if (codeToCheck.includes(pattern)) {
        score += weight;
      }
    });
    
    // If critical patterns found, cap total at 10 but flag as high-risk
    // Note: Removed early return to allow all patterns to be scored
    // if (score >= 10) return 10;
    
    // Add debug logging for pattern matching
    this.log('debug', 'Security pattern matching:', {
      criticalMatches: criticalPatterns.filter(p => codeToCheck.includes(p.pattern)),
      highRiskMatches: highRiskPatterns.filter(p => codeToCheck.includes(p.pattern)),
      mediumRiskMatches: mediumRiskPatterns.filter(p => codeToCheck.includes(p.pattern)),
      currentScore: score
    });
    
    // Score high-risk patterns
    highRiskPatterns.forEach(({ pattern, weight }) => {
      if (codeToCheck.includes(pattern)) {
        score += weight;
      }
    });
    
    // Score medium-risk patterns
    mediumRiskPatterns.forEach(({ pattern, weight }) => {
      if (codeToCheck.includes(pattern)) {
        score += weight;
      }
    });
    
    // Score low-risk patterns (capped at 2 points total)
    const lowRiskCount = lowRiskPatterns.filter(pattern => 
      codeToCheck.includes(pattern)
    ).length;
    score += Math.min(lowRiskCount, 2);
    
    // Security imports add significant weight
    const criticalSecurityImports = [
      'bcrypt', 'argon2', 'crypto', 'jsonwebtoken', 'passport'
    ];
    
    const mediumSecurityImports = [
      'helmet', 'cors', 'express-session', 'cookie-parser'
    ];
    
    criticalSecurityImports.forEach(imp => {
      if (imports.some(importStr => importStr.includes(imp))) {
        score += 3;
      }
    });
    
    mediumSecurityImports.forEach(imp => {
      if (imports.some(importStr => importStr.includes(imp))) {
        score += 1;
      }
    });
    
    const finalScore = Math.min(score, 10); // Cap at 10
    
    this.log('debug', 'Security score breakdown:', {
      finalScore,
      criticalMatches: criticalPatterns.filter(p => codeToCheck.includes(p.pattern)),
      highRiskMatches: highRiskPatterns.filter(p => codeToCheck.includes(p.pattern)),
      mediumRiskMatches: mediumRiskPatterns.filter(p => codeToCheck.includes(p.pattern)),
      lowRiskMatches: lowRiskPatterns.filter(p => codeToCheck.includes(p)),
      criticalImportMatches: criticalSecurityImports.filter(imp => imports.some(i => i.includes(imp))),
      mediumImportMatches: mediumSecurityImports.filter(imp => imports.some(i => i.includes(imp)))
    });
    
    return finalScore;
  }

  /**
   * Enhanced complexity score with cyclomatic complexity approximation
   */
  private calculateComplexityScore(selectedCode: string, fullCode: string): number {
    let score = 0;
    const codeToCheck = selectedCode || fullCode;
    
    // Count structural elements with appropriate weights
    const classCount = (codeToCheck.match(/\bclass\s+\w+/g) || []).length;
    const functionCount = (codeToCheck.match(/\bfunction\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g) || []).length;
    const arrowFunctionCount = (codeToCheck.match(/\([^)]*\)\s*=>\s*{/g) || []).length;
    
    score += classCount * 2;
    score += functionCount * 1;
    score += arrowFunctionCount * 0.5;
    
    // Control flow complexity (approximates cyclomatic complexity)
    const ifCount = (codeToCheck.match(/\bif\s*\(/g) || []).length;
    const elseCount = (codeToCheck.match(/\belse\b/g) || []).length;
    const switchCount = (codeToCheck.match(/\bswitch\s*\(/g) || []).length;
    const caseCount = (codeToCheck.match(/\bcase\s+/g) || []).length;
    const loopCount = (codeToCheck.match(/\b(for|while|do)\s*\(/g) || []).length;
    const ternaryCount = (codeToCheck.match(/\?[^:]+:/g) || []).length;
    
    score += ifCount * 0.5;
    score += elseCount * 0.3;
    score += switchCount * 1;
    score += caseCount * 0.3;
    score += loopCount * 0.7;
    score += ternaryCount * 0.4;
    
    // Async/error handling complexity
    const asyncCount = (codeToCheck.match(/\basync\b/g) || []).length;
    const awaitCount = (codeToCheck.match(/\bawait\b/g) || []).length;
    const tryCatchCount = (codeToCheck.match(/\btry\s*{/g) || []).length;
    const promiseCount = (codeToCheck.match(/\.then\(|\.catch\(/g) || []).length;
    
    score += Math.min(asyncCount * 0.5, 2);
    score += Math.min(awaitCount * 0.3, 2);
    score += tryCatchCount * 0.5;
    score += promiseCount * 0.4;
    
    // Nesting depth (approximate via brace counting)
    const maxNesting = this.calculateMaxNestingDepth(codeToCheck);
    score += Math.min(maxNesting * 0.7, 3);
    
    // Callback complexity
    const callbackCount = (codeToCheck.match(/\)\s*=>\s*{/g) || []).length;
    score += Math.min(callbackCount * 0.3, 2);
    
    return Math.min(Math.round(score * 10) / 10, 10); // Cap at 10, round to 1 decimal
  }

  /**
   * Calculate maximum nesting depth in code
   */
  private calculateMaxNestingDepth(code: string): number {
    let maxDepth = 0;
    let currentDepth = 0;
    
    for (const char of code) {
      if (char === '{') {
        currentDepth++;
        maxDepth = Math.max(maxDepth, currentDepth);
      } else if (char === '}') {
        currentDepth = Math.max(0, currentDepth - 1);
      }
    }
    
    return maxDepth;
  }

  /**
   * Enhanced pattern detection with weighted confidence
   */
  private detectCodePatterns(selectedCode: string, fullCode: string, imports: string[]): string[] {
    const patterns: string[] = [];
    const codeToCheck = selectedCode || fullCode;
    
    // Authentication patterns (high confidence)
    const authPatterns = [
      /passport\.(authenticate|use)/,
      /jwt\.(sign|verify)/,
      /bcrypt\.(hash|compare)/,
      /login|signin|authenticate/i,
      // Add more authentication patterns
      /authenticate_user|authenticate|authentication/i,
      /user_auth|auth_user|verify_user|validate_user/i,
      /login_user|user_login|signin_user/i,
      /async\s+def\s+authenticate|def\s+authenticate/i
    ];
    if (authPatterns.some(p => p.test(codeToCheck))) {
      patterns.push('authentication');
    }
    
    // API/REST patterns (high confidence)
    const apiPatterns = [
      /app\.(get|post|put|patch|delete)\(/,
      /router\./,
      /express\(\)/,
      /@(Get|Post|Put|Delete|Controller)/
    ];
    if (apiPatterns.some(p => p.test(codeToCheck)) || 
        (codeToCheck.includes('endpoint') || codeToCheck.includes('route'))) {
      patterns.push('api');
    }
    
    // Database patterns (high confidence)
    const dbPatterns = [
      /\.(find|findOne|findMany|create|update|delete|save)\(/,
      /(select|insert|update|delete)\s+(from|into|where)/i,
      /schema|migration|query/i
    ];
    if (dbPatterns.some(p => p.test(codeToCheck)) || 
        imports.some(imp => ['mongoose', 'sequelize', 'typeorm', 'prisma', 'knex'].some(db => imp.includes(db)))) {
      patterns.push('database');
    }
    
    // Testing patterns (high confidence)
    const testPatterns = [
      /\b(describe|it|test|expect|assert)\s*\(/,
      /beforeEach|afterEach|beforeAll|afterAll/,
      /@Test|@Suite/
    ];
    if (testPatterns.some(p => p.test(codeToCheck))) {
      patterns.push('testing');
    }
    
    // Enhanced security pattern detection
    const securityPatterns = [
      /threat\w*detect/i,     // Matches "ThreatDetector", "threat_detector"
      /security\w*event/i,    // Matches "SecurityEvent", "security_event"
      /vulnerability\w*scan/i, // Matches "VulnerabilityScanner"
      /attack\w*detect/i,     // Matches "AttackDetector"
      /breach\w*monitor/i,    // Matches "BreachMonitor"
      /incident\w*response/i, // Matches "IncidentResponse"
      // Add authentication patterns
      /authenticate\w*user/i,    // Matches "authenticate_user"
      /user\w*authenticate/i,    // Matches "user_authenticate"
      /async\s+def\s+authenticate/i, // Matches "async def authenticate"
      /def\s+authenticate/i,     // Matches "def authenticate"
      /login\w*user/i,          // Matches "login_user"
      /user\w*login/i,          // Matches "user_login"
      /signin\w*user/i,         // Matches "signin_user"
      /verify\w*user/i          // Matches "verify_user"
    ];

    if (securityPatterns.some(p => p.test(codeToCheck))) {
      patterns.push('security-detection');
    }
    
    // Engineering patterns (high confidence)
    const engineeringPatterns = [
      /class\s+\w*cache/i,        // Matches "class LRUCache", "class Cache"
      /thread\s*safe/i,           // Matches "Thread-safe"
      /lru\s*cache/i,             // Matches "LRU cache"
      /data\s*structure/i,        // Matches "data structure"
      /algorithm/i,               // Matches "algorithm"
      /optimization/i,            // Matches "optimization"
      /performance/i,             // Matches "performance"
      /max_size|maxsize/i,        // Matches "max_size", "maxsize"
      /access_order|accessorder/i, // Matches "access_order", "accessorder"
      /deque|queue|stack/i,       // Matches "deque", "queue", "stack"
      /async\s+def\s+(get|set|put|remove)/i, // Matches async cache methods
      /def\s+(get|set|put|remove)/i,        // Matches cache methods
      /eviction|evict/i,          // Matches "eviction", "evict"
      /capacity|size|limit/i      // Matches cache capacity terms
    ];

    if (engineeringPatterns.some(p => p.test(codeToCheck))) {
      patterns.push('engineering');
    }
    
    // Add engineering keyword detection
    const engineeringKeywords = [
      'lru', 'cache', 'thread-safe', 'threadsafe', 'max_size', 'maxsize',
      'access_order', 'accessorder', 'deque', 'eviction', 'capacity',
      'performance', 'optimization', 'algorithm', 'data structure'
    ];

    const hasEngineeringKeywords = engineeringKeywords.some(keyword => 
      codeToCheck.includes(keyword.toLowerCase())
    );

    if (hasEngineeringKeywords) {
      patterns.push('engineering');
    }
    
    // Configuration patterns (medium confidence)
    if (codeToCheck.includes('config') || 
        codeToCheck.includes('settings') || 
        codeToCheck.includes('environment')) {
      patterns.push('configuration');
    }
    
    // State management patterns (medium confidence)
    const statePatterns = [
      /useState|useReducer|useContext/,
      /redux|vuex|mobx|zustand/i,
      /state\s*=|this\.state/
    ];
    if (statePatterns.some(p => p.test(codeToCheck))) {
      patterns.push('state-management');
    }
    
    // Async/concurrent patterns (medium confidence)
    const asyncPatterns = [
      /async\s+function|async\s*\(/,
      /await\s+/,
      /Promise\.(all|race|any|allSettled)/,
      /\.then\(|\.catch\(/
    ];
    if (asyncPatterns.some(p => p.test(codeToCheck))) {
      patterns.push('async-programming');
    }
    
    // Error handling patterns (low confidence)
    if (codeToCheck.includes('try') && codeToCheck.includes('catch')) {
      patterns.push('error-handling');
    }
    
    // Performance optimization patterns (low confidence)
    const perfPatterns = [
      /memo|useMemo|useCallback|React\.memo/,
      /debounce|throttle/,
      /cache|memoize/i
    ];
    if (perfPatterns.some(p => p.test(codeToCheck))) {
      patterns.push('performance-optimization');
    }
    
    // Security patterns (already covered in security score, but flag for completeness)
    if (codeToCheck.includes('sanitize') || 
        codeToCheck.includes('validate') || 
        codeToCheck.includes('csrf') || 
        codeToCheck.includes('xss')) {
      patterns.push('security-hardening');
    }
    
    return patterns;
  }

  /**
   * Enhanced vulnerable pattern detection with severity levels
   */
  private hasVulnerablePatterns(selectedCode: string, fullCode: string): boolean {
    const codeToCheck = selectedCode || fullCode;
    
    // Critical vulnerability patterns (immediate security bot trigger)
    const criticalVulnerabilities = [
      // SQL Injection - more sophisticated detection
      /[`'"]\s*SELECT\s+.*\$\{.*\}\s*[`'"]/i,
      /[`'"]\s*INSERT\s+.*\$\{.*\}\s*[`'"]/i,
      /[`'"]\s*UPDATE\s+.*\$\{.*\}\s*[`'"]/i,
      /[`'"]\s*DELETE\s+.*\$\{.*\}\s*[`'"]/i,
      /query\s*\(\s*.*\+.*req\./i,
      /execute\s*\(\s*.*\+.*req\./i,
      
      // Direct XSS vulnerabilities
      /innerHTML\s*=\s*(req\.|.*\$\{req\.)/i,
      /document\.write\s*\(\s*(req\.|.*\$\{req\.)/i,
      /dangerouslySetInnerHTML.*req\./i,
      
      // Command injection
      /exec\s*\(\s*(req\.|.*\$\{req\.)/i,
      /spawn\s*\(\s*(req\.|.*\$\{req\.)/i,
      /execSync\s*\(\s*(req\.|.*\$\{req\.)/i,
      
      // Path traversal
      /readFile\s*\(\s*(req\.|.*\$\{req\.)/i,
      /writeFile\s*\(\s*(req\.|.*\$\{req\.)/i,
      /unlink\s*\(\s*(req\.|.*\$\{req\.)/i,
      
      // Hardcoded secrets (high entropy strings)
      /password\s*=\s*['"][a-zA-Z0-9!@#$%^&*]{8,}['"]/i,
      /secret\s*=\s*['"][a-zA-Z0-9!@#$%^&*]{16,}['"]/i,
      /api[_-]?key\s*=\s*['"][a-zA-Z0-9]{16,}['"]/i,
      /private[_-]?key\s*=\s*['"]-----BEGIN/i
    ];
    
    // High-risk patterns (strong security concern)
    const highRiskPatterns = [
      // Unsafe redirects
      /res\.redirect\s*\(\s*req\./i,
      /window\.location\s*=\s*.*req\./i,
      
      // Eval usage with user input
      /eval\s*\(\s*(req\.|.*\$\{req\.)/i,
      /Function\s*\(\s*(req\.|.*\$\{req\.)/i,
      
      // Unsafe deserialization
      /JSON\.parse\s*\(\s*req\./i,
      /unserialize\s*\(\s*req\./i,
      
      // Missing authentication checks
      /app\.(get|post|put|delete).*(?!.*auth|.*verifyToken|.*isAuthenticated)/i
    ];
    
    // Medium-risk patterns (potential security issues)
    const mediumRiskPatterns = [
      // Missing input validation
      /req\.(body|query|params)\.\w+(?!.*validate|.*sanitize)/,
      
      // Weak crypto
      /crypto\.createCipher(?!.*256)/i, // Non-GCM modes
      /md5|sha1(?!.*hmac)/i, // Weak hashing
      
      // Insecure random
      /Math\.random\(\).*(?:password|token|session|key)/i,
      
      // Cookie without security flags
      /res\.cookie\(.*(?!.*httpOnly|.*secure)/i
    ];
    
    // Check critical vulnerabilities first (immediate trigger)
    if (criticalVulnerabilities.some(pattern => pattern.test(codeToCheck))) {
      console.warn('⚠️ CRITICAL VULNERABILITY DETECTED - Triggering Security Bot');
      return true;
    }
    
    // Check high-risk patterns (trigger with multiple matches)
    const highRiskMatches = highRiskPatterns.filter(pattern => 
      pattern.test(codeToCheck)
    ).length;
    
    if (highRiskMatches >= 1) {
      console.warn(`⚠️ HIGH-RISK PATTERNS DETECTED (${highRiskMatches}) - Triggering Security Bot`);
      return true;
    }
    
    // Check medium-risk patterns (trigger with multiple matches)
    const mediumRiskMatches = mediumRiskPatterns.filter(pattern => 
      pattern.test(codeToCheck)
    ).length;
    
    if (mediumRiskMatches >= 2) {
      console.warn(`⚠️ MULTIPLE SECURITY CONCERNS (${mediumRiskMatches}) - Triggering Security Bot`);
      return true;
    }
    
    return false;
  }

  /**
   * Gets a list of all available bots for fallback scenarios
   */
  getAvailableBots(): AgentConfig[] {
    return this.registry.listAgents();
  }

  /**
   * Enhanced default bot selection with intelligent fallback
   */
  getDefaultBot(): AgentConfig | null {
    // Priority order for default bot selection
    const fallbackOrder = ['e', 'pa', 't', 'securitybot', 'docsbot'];
    
    for (const botId of fallbackOrder) {
      const bot = this.registry.getAgent(botId);
      if (bot) {
        console.log(`ℹ️ Using default fallback bot: ${botId}`);
        return bot;
      }
    }
    
    // Ultimate fallback: first available bot
      const bots = this.registry.listAgents();
    if (bots.length > 0) {
      console.warn(`⚠️ Using first available bot: ${bots[0].name || bots[0].fullName}`);
      return bots[0];
    }
    
    console.error('❌ No bots available in registry');
    return null;
  }

  /**
   * Get detailed selection metrics for debugging/monitoring
   */
  getSelectionMetrics(context: CapturedContext): {
    context: BotSelectionContext;
    result: BotSelectionResult;
    timestamp: number;
  } {
    const selectionContext = this.analyzeContext(context);
    const result = this.getBotWithConfidence(selectionContext);
    
    return {
      context: selectionContext,
      result,
      timestamp: Date.now()
    };
  }

  /**
   * Validate bot selection quality (for testing/monitoring)
   */
  validateSelection(context: CapturedContext, expectedBotId?: string): {
    isValid: boolean;
    confidence: number;
    reasoning: string;
    suggestedAlternatives: string[];
  } {
    const metrics = this.getSelectionMetrics(context);
    const { result } = metrics;
    
    const isValid = expectedBotId ? result.botId === expectedBotId : result.confidence >= 6;
    const suggestedAlternatives = result.fallbackBots.slice(0, 2);
    
    return {
      isValid,
      confidence: result.confidence,
      reasoning: result.reasoning,
      suggestedAlternatives
    };
  }

  /**
   * Validate weight configuration
   */
  private validateWeights(): boolean {
    const requiredWeights = ['SECURITY', 'ENGINEERING', 'TESTING', 'DOCUMENTATION', 'ARCHITECT'];
    const isValid = requiredWeights.every(weight => this.WEIGHTS[weight as keyof typeof this.WEIGHTS]);
    
    if (!isValid) {
      console.error('❌ Weight configuration is invalid:', this.WEIGHTS);
    }
    
    return isValid;
  }

  /**
   * Update metrics after selection
   */
  private updateMetrics(startTime: number, confidence: number, success: boolean) {
    const selectionTime = Date.now() - startTime;
    this.metrics.selectionTimes.push(selectionTime);
    
    // Keep only last 100 selection times for rolling average
    if (this.metrics.selectionTimes.length > 100) {
      this.metrics.selectionTimes.shift();
    }
    
    // Update average confidence
    const totalConfidence = this.metrics.averageConfidence * (this.metrics.totalSelections - 1) + confidence;
    this.metrics.averageConfidence = totalConfidence / this.metrics.totalSelections;
    
    this.log('debug', 'Selection metrics updated', {
      selectionTime,
      confidence,
      success,
      totalSelections: this.metrics.totalSelections,
      averageConfidence: this.metrics.averageConfidence
    });
  }

  /**
   * Get performance metrics
   */
  getMetrics() {
    const averageSelectionTime = this.metrics.selectionTimes.length > 0 
      ? this.metrics.selectionTimes.reduce((a, b) => a + b, 0) / this.metrics.selectionTimes.length 
      : 0;
    
    return {
      ...this.metrics,
      averageSelectionTime,
      successRate: this.metrics.totalSelections > 0 
        ? (this.metrics.successfulSelections / this.metrics.totalSelections) * 100 
        : 0,
      fallbackRate: this.metrics.totalSelections > 0 
        ? (this.metrics.fallbackUsage / this.metrics.totalSelections) * 100 
        : 0
    };
  }

  /**
   * Reset metrics (useful for testing)
   */
  resetMetrics() {
    this.metrics = {
      totalSelections: 0,
      successfulSelections: 0,
      fallbackUsage: 0,
      averageConfidence: 0,
      selectionTimes: []
    };
  }

  /**
   * Debug logging utility
   */
  private log(level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: any) {
    if (this.debugMode || level !== 'debug') {
      console[level](`[BotSelector] ${message}`, data || '');
    }
  }
}
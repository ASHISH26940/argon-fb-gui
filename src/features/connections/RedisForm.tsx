import { Server, Database, Eye, EyeOff, AlertCircle, Info, CheckCircle, XCircle } from "lucide-react";
import { useConnection } from "./ConnectionContext";
import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";

export function RedisForm() {
  const {
    redisHost,
    setRedisHost,
    redisPort,
    setRedisPort,
    redisPassword,
    setRedisPassword,
    redisDbIndex,
    setRedisDbIndex,
    loading,
    error,
    handleConnect,
    dockerStatus,
    handleDockerSpinUp,
  } = useConnection();

  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<{
    score: number;
    feedback: string[];
    suggestions: string[];
  }>({ score: 0, feedback: [], suggestions: [] });

  // Analyze password strength and provide suggestions
  const analyzePassword = (pwd: string) => {
    const feedback: string[] = [];
    const suggestions: string[] = [];
    let score = 0;

    if (pwd.length === 0) {
      return { 
        score: 0, 
        feedback: ["No password entered"], 
        suggestions: ["Try: redis123", "Try: MyRedis@2024", "Try: Dev_Pass_001"] 
      };
    }

    // Length check
    if (pwd.length < 6) {
      feedback.push("Too short (minimum 6 characters)");
      suggestions.push(`Add ${6 - pwd.length} more character${6 - pwd.length > 1 ? 's' : ''}`);
    } else {
      score += 1;
    }

    // Character type checks
    const hasLowercase = /[a-z]/.test(pwd);
    const hasUppercase = /[A-Z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    const hasSpecial = /[^A-Za-z0-9]/.test(pwd);

    if (!hasLowercase && !hasUppercase) {
      feedback.push("Missing letters");
      suggestions.push(`Try adding letters: ${pwd}abc`);
    } else {
      score += 1;
    }

    if (!hasNumber) {
      feedback.push("Missing numbers");
      suggestions.push(`Try adding numbers: ${pwd}123`);
    } else {
      score += 1;
    }

    if (!hasSpecial) {
      feedback.push("Missing special characters");
      suggestions.push(`Try adding symbols: ${pwd}@!`);
    } else {
      score += 1;
    }

    if (!hasUppercase && hasLowercase) {
      feedback.push("Consider mixing case");
      suggestions.push(`Try: ${pwd.charAt(0).toUpperCase()}${pwd.slice(1)}`);
    }

    if (score >= 3) {
      feedback.push("Strong password ✓");
    }

    return { score, feedback, suggestions: suggestions.slice(0, 3) };
  };

  useEffect(() => {
    setPasswordStrength(analyzePassword(redisPassword));
  }, [redisPassword]);

  // Listen for Docker success event to auto-populate connection fields
  useEffect(() => {
    const unlistenSuccess = listen<string>("docker-success", (event) => {
      const msg = event.payload || "";
      
      // Parse the message: "Created redis container 'argon_redis_12345' on port 18200. Password: abc123xyz"
      const portMatch = msg.match(/port (\d+)/);
      const passMatch = msg.match(/Password: (\S+)/);
      
      if (msg.toLowerCase().includes("redis")) {
        // Auto-populate fields with Docker container details
        if (portMatch) {
          setRedisPort(portMatch[1]);
        }
        if (passMatch) {
          setRedisPassword(passMatch[1]);
        }
        setRedisHost("localhost");
        // redisDbIndex stays at default "0"
      }
    });

    return () => {
      unlistenSuccess.then((unlisten) => unlisten());
    };
  }, [setRedisHost, setRedisPort, setRedisPassword]);

  // Parse error message to provide specific hints
  const parseErrorHints = (errorMsg: string) => {
    if (!errorMsg) return null;

    const lowerError = errorMsg.toLowerCase();

    if (lowerError.includes("noauth") || lowerError.includes("authentication required")) {
      return {
        type: "auth-required",
        title: "Authentication Required",
        message: "Redis server requires a password",
        hints: [
          "The server has password protection enabled",
          "If using Docker, check console for: 'Password: xxxxx'",
          "Try the default password or check redis.conf",
        ],
        suggestions: ["Leave empty for no auth", "Check server logs for password"],
      };
    }

    if (lowerError.includes("wrongpass") || lowerError.includes("authentication failed") || lowerError.includes("invalid password")) {
      return {
        type: "wrong-password",
        title: "Wrong Password",
        message: "The password you entered is incorrect",
        hints: [
          "Check redis.conf for 'requirepass' value",
          "Run: redis-cli CONFIG GET requirepass",
          "If using Docker 'SPIN UP REDIS', check terminal output",
          "Password is case-sensitive and must match exactly",
        ],
        suggestions: [
          redisPassword ? `Try: ${redisPassword}123` : "Try: redis123",
          "Try: admin",
          "Try: password",
          "Try: Dev123!",
        ],
      };
    }

    if (lowerError.includes("connection refused") || lowerError.includes("econnrefused")) {
      return {
        type: "connection-refused",
        title: "Connection Refused",
        message: "Cannot connect to Redis server",
        hints: [
          "Is Redis running? Check with: redis-cli ping",
          `Verify host: ${redisHost} and port: ${redisPort}`,
          "Check if firewall is blocking the connection",
        ],
        suggestions: [],
      };
    }

    if (lowerError.includes("timeout")) {
      return {
        type: "timeout",
        title: "Connection Timeout",
        message: "Server is not responding",
        hints: [
          "Server might be overloaded or unreachable",
          "Check network connectivity",
          "Verify the host address and port are correct",
        ],
        suggestions: [],
      };
    }

    return {
      type: "generic",
      title: "Connection Failed",
      message: errorMsg,
      hints: ["Check your connection details and try again"],
      suggestions: [],
    };
  };

  const errorHints = error ? parseErrorHints(error) : null;

  return (
    <div className="space-y-6">
      {/* Connection Details */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#283618] uppercase tracking-wide">
          Redis Connection Details
        </h3>

        <div className="grid grid-cols-2 gap-4">
          {/* Host */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#283618]">
              <Server className="w-4 h-4 inline mr-1" />
              Host
            </label>
            <input
              type="text"
              value={redisHost}
              onChange={(e) => setRedisHost(e.target.value)}
              placeholder="localhost"
              className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
            />
          </div>

          {/* Port */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#283618]">Port</label>
            <input
              type="text"
              value={redisPort}
              onChange={(e) => setRedisPort(e.target.value)}
              placeholder="6379"
              className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
            />
          </div>
        </div>

        {/* Password with Strength Indicator */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-[#283618] flex items-center justify-between">
            <span>Password (optional)</span>
            {redisPassword && (
              <span className="text-xs text-[#606C38]">
                Strength: {passwordStrength.score}/4
              </span>
            )}
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={redisPassword}
              onChange={(e) => setRedisPassword(e.target.value)}
              placeholder="Leave empty if no auth"
              className="w-full px-3 py-2 pr-10 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#606C38] hover:text-[#283618]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Password Strength Bar */}
          {redisPassword && (
            <div className="space-y-1">
              <div className="h-1 w-full bg-[#EBE5CE] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    passwordStrength.score === 0
                      ? "w-0"
                      : passwordStrength.score === 1
                      ? "w-1/4 bg-red-500"
                      : passwordStrength.score === 2
                      ? "w-2/4 bg-yellow-500"
                      : passwordStrength.score === 3
                      ? "w-3/4 bg-blue-500"
                      : "w-full bg-green-500"
                  }`}
                />
              </div>

              {/* Password Feedback */}
              {passwordStrength.feedback.length > 0 && (
                <div className="text-xs text-[#606C38] space-y-1">
                  {passwordStrength.feedback.map((fb, idx) => (
                    <div key={idx} className="flex items-start gap-1">
                      {passwordStrength.score >= 3 ? (
                        <CheckCircle className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
                      ) : (
                        <Info className="w-3 h-3 text-[#BC6C25] mt-0.5 flex-shrink-0" />
                      )}
                      <span>{fb}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Password Suggestions */}
              {passwordStrength.suggestions.length > 0 && passwordStrength.score < 3 && (
                <div className="mt-2 p-2 bg-[#DDA15E]/10 border border-[#DDA15E]/30 rounded text-xs">
                  <div className="font-medium text-[#283618] mb-1">Suggestions:</div>
                  <div className="space-y-1">
                    {passwordStrength.suggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        onClick={() => setRedisPassword(suggestion)}
                        className="block w-full text-left px-2 py-1 hover:bg-[#DDA15E]/20 rounded text-[#283618] font-mono"
                      >
                        → {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Database Index */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-[#283618]">
            <Database className="w-4 h-4 inline mr-1" />
            Database Index
          </label>
          <input
            type="text"
            value={redisDbIndex}
            onChange={(e) => setRedisDbIndex(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
          />
        </div>
      </div>

      {/* Docker Status Display */}
      {dockerStatus && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-blue-900">{dockerStatus}</span>
          </div>
        </div>
      )}

      {/* Error Display with Smart Hints */}
      {errorHints && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md space-y-3">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-red-900">{errorHints.title}</h4>
              <p className="text-sm text-red-700 mt-1">{errorHints.message}</p>
            </div>
          </div>

          {/* Hints */}
          {errorHints.hints.length > 0 && (
            <div className="pl-8 space-y-2">
              <div className="text-xs font-semibold text-red-900 uppercase tracking-wide">
                How to Fix:
              </div>
              <ul className="text-sm text-red-800 space-y-1">
                {errorHints.hints.map((hint, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-red-400 mt-0.5">•</span>
                    <span>{hint}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Password Suggestions on Error */}
          {errorHints.suggestions.length > 0 && (
            <div className="pl-8 space-y-2">
              <div className="text-xs font-semibold text-red-900 uppercase tracking-wide">
                Try These Passwords:
              </div>
              <div className="grid grid-cols-2 gap-2">
                {errorHints.suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => setRedisPassword(suggestion)}
                    className="px-3 py-2 bg-white border border-red-300 rounded text-sm text-[#283618] font-mono hover:bg-red-50 hover:border-red-400 transition-colors text-left"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Connect Button */}
      <button
        onClick={handleConnect}
        disabled={loading}
        className="w-full px-4 py-3 bg-[#BC6C25] text-white font-semibold rounded-md hover:bg-[#BC6C25]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Connecting...
          </span>
        ) : (
          "CONNECT"
        )}
      </button>
    </div>
  );
}

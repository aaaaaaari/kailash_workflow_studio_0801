# TDD Approach for Frontend Missing Features

## 🧪 CONTRACT-FIRST FRONTEND DEVELOPMENT

**Methodology**: Applying SDK Gold Standards to Frontend Development  
**Source**: Based on `sdk-users/7-gold-standards/test_creation_guide.md`  
**Principle**: Write contracts and tests BEFORE implementation

## 📋 PRE-IMPLEMENTATION RESEARCH CHECKLIST

### ✅ Phase 1: Contract Research (MANDATORY before writing ANY code)

**1.1 Backend API Contract Research**
```bash
# Research existing API patterns
grep -r "gateway" src/studio/api/ --include="*.py" -A 5
grep -r "streaming" src/studio/api/ --include="*.py" -A 5  
grep -r "chat" src/studio/api/ --include="*.py" -A 5

# Document actual backend contracts
find src/studio/api/v1/endpoints/ -name "*.py" -exec grep -l "gateway\|chat\|workflow" {} \;
```

**1.2 Frontend Type Contract Research**
```bash
# Check existing frontend patterns
grep -r "interface.*Response" src/types/ --include="*.ts" -A 10
grep -r "interface.*Request" src/types/ --include="*.ts" -A 10

# Study existing component patterns
find src/components/ -name "*.tsx" -exec grep -l "interface\|type" {} \;
```

**1.3 State Management Pattern Research**
```bash
# Research existing store patterns
find src/store/ -name "*.ts" -exec grep -l "interface\|type" {} \;
grep -r "useState\|useEffect" src/components/ --include="*.tsx" | head -20
```

### ✅ Phase 2: Output Structure Research
```typescript
// Document expected response structures from backend research
interface BackendContractAnalysis {
  gateways: {
    listResponse: Gateway[];
    createResponse: Gateway;
    updateResponse: Gateway;
    deleteResponse: void;
  };
  streaming: {
    chatEventStructure: ChatStreamEvent;
    connectionStatus: ConnectionState;
    errorHandling: StreamError;
  };
  workflows: {
    statusResponse: WorkflowStatus;
    operationResponse: OperationResult;
  };
}
```

## 🏗️ SYSTEMATIC TEST CREATION PROCESS

### Template 1: API Integration Test (Contract-First)

```typescript
/**
 * RESEARCH COMPLETED:
 * ✅ Backend API: /api/gateways endpoints analyzed
 * ✅ Request/Response types: Documented from actual backend
 * ✅ Error patterns: Studied existing API error handling
 * ✅ Authentication: Session-based auth pattern verified
 * ✅ Parameter validation: Required fields identified
 */

describe('GatewayService - Contract-First Integration', () => {
  beforeEach(() => {
    // RESEARCH: Based on existing authStore patterns
    authStore.setSessionId('test-session-123');
  });

  describe('createGateway', () => {
    it('should create gateway with valid parameters', async () => {
      // PHASE 1: CONTRACT-RESEARCHED PARAMETERS
      const gatewayRequest: CreateGatewayRequest = {
        name: 'Test Gateway',
        description: 'Test Description',
        configuration: {
          port: 8080,
          protocol: 'http'
        },
        // Based on backend contract research:
        tenant_id: 'test-tenant',  // Required field from backend
        workflows: []  // Optional array per contract
      };

      // PHASE 2: MOCK BASED ON RESEARCHED RESPONSE STRUCTURE
      const expectedResponse: Gateway = {
        id: 'gateway-123',
        name: 'Test Gateway',
        status: 'active',
        created_at: '2025-07-26T00:00:00Z',
        // Full structure from backend contract research
        configuration: gatewayRequest.configuration,
        tenant_id: 'test-tenant'
      };

      // Mock based on researched API patterns
      jest.spyOn(apiClient, 'post').mockResolvedValue(expectedResponse);

      // PHASE 3: EXECUTION
      const gatewayService = new GatewayService();
      const result = await gatewayService.createGateway(gatewayRequest);

      // PHASE 4: CONTRACT-BASED VALIDATION
      expect(apiClient.post).toHaveBeenCalledWith('/api/gateways', gatewayRequest);
      expect(result).toEqual(expectedResponse);
      expect(result.id).toBeDefined(); // Required field per contract
      expect(result.status).toBe('active'); // Default status per contract
    });

    it('should handle validation errors per backend contract', async () => {
      const invalidRequest = {
        name: '', // Invalid - required field per contract research
        // Missing required tenant_id per backend contract
      };

      const expectedError = {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: {
          field: 'name',
          reason: 'Required field cannot be empty'
        }
      };

      jest.spyOn(apiClient, 'post').mockRejectedValue(new Error(expectedError.message));

      const gatewayService = new GatewayService();
      
      await expect(gatewayService.createGateway(invalidRequest))
        .rejects.toThrow(expectedError.message);
    });
  });
});
```

### Template 2: React Component Test (Contract-First)

```typescript
/**
 * RESEARCH COMPLETED:
 * ✅ Component props: Analyzed similar components for prop patterns
 * ✅ State management: Documented state flow from store research
 * ✅ Event handling: Studied existing event patterns
 * ✅ Rendering: Component structure based on design research
 */

describe('GatewayList Component - Contract-First', () => {
  // RESEARCH: Based on existing component test patterns
  const mockGateways: Gateway[] = [
    {
      id: 'gateway-1',
      name: 'Production Gateway',
      status: 'active',
      created_at: '2025-07-26T00:00:00Z',
      configuration: { port: 8080 },
      tenant_id: 'test-tenant'
    },
    {
      id: 'gateway-2', 
      name: 'Development Gateway',
      status: 'inactive',
      created_at: '2025-07-25T00:00:00Z',
      configuration: { port: 8081 },
      tenant_id: 'test-tenant'
    }
  ];

  beforeEach(() => {
    // Mock service layer based on contract research
    jest.spyOn(GatewayService.prototype, 'listGateways')
      .mockResolvedValue(mockGateways);
  });

  it('should render gateway list with correct data structure', async () => {
    render(<GatewayList />);

    // Wait for data loading based on researched async patterns
    await waitFor(() => {
      expect(screen.getByText('Production Gateway')).toBeInTheDocument();
    });

    // VALIDATION: Based on researched component output structure
    expect(screen.getByText('Production Gateway')).toBeInTheDocument();
    expect(screen.getByText('Development Gateway')).toBeInTheDocument();
    
    // Status indicators per design research
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('inactive')).toBeInTheDocument();
  });

  it('should handle gateway operations per contract', async () => {
    const mockDelete = jest.spyOn(GatewayService.prototype, 'deleteGateway')
      .mockResolvedValue(undefined);

    render(<GatewayList />);

    await waitFor(() => {
      expect(screen.getByText('Production Gateway')).toBeInTheDocument();
    });

    // Find delete button (based on UI research)
    const deleteButton = screen.getByRole('button', { name: /delete.*production/i });
    fireEvent.click(deleteButton);

    // Confirmation dialog per UX research
    const confirmButton = screen.getByRole('button', { name: /confirm/i });
    fireEvent.click(confirmButton);

    // Verify service call with correct parameters
    expect(mockDelete).toHaveBeenCalledWith('gateway-1');
  });
});
```

### Template 3: Streaming Service Test (Contract-First)

```typescript
/**
 * RESEARCH COMPLETED:
 * ✅ SSE patterns: Analyzed EventSource usage patterns
 * ✅ WebSocket patterns: Documented connection handling
 * ✅ Error handling: Researched reconnection strategies
 * ✅ Authentication: Session-based streaming auth verified
 */

describe('StreamingService - Contract-First', () => {
  let mockEventSource: jest.Mocked<EventSource>;
  let streamingService: StreamingService;

  beforeEach(() => {
    // Mock EventSource based on research
    mockEventSource = {
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      close: jest.fn(),
      readyState: EventSource.CONNECTING,
      url: '',
      withCredentials: false,
      CONNECTING: 0,
      OPEN: 1,
      CLOSED: 2,
      onerror: null,
      onmessage: null,
      onopen: null,
      dispatchEvent: jest.fn()
    };

    // @ts-ignore
    global.EventSource = jest.fn(() => mockEventSource);
    
    streamingService = new StreamingService();
  });

  it('should establish SSE connection with session authentication', () => {
    const sessionId = 'test-session-123';
    authStore.setSessionId(sessionId);

    streamingService.connectToChat(sessionId);

    // Verify connection established with correct URL and auth
    expect(global.EventSource).toHaveBeenCalledWith(
      expect.stringContaining(`/api/chat/stream/${sessionId}`)
    );
    
    // Verify event listeners registered per research
    expect(mockEventSource.addEventListener).toHaveBeenCalledWith(
      'message', expect.any(Function)
    );
    expect(mockEventSource.addEventListener).toHaveBeenCalledWith(
      'error', expect.any(Function)
    );
  });

  it('should handle streaming messages per contract', () => {
    const sessionId = 'test-session-123';
    const mockCallback = jest.fn();
    
    streamingService.connectToChat(sessionId);
    streamingService.onMessage(mockCallback);

    // Simulate SSE message based on researched structure
    const messageEvent = new MessageEvent('message', {
      data: JSON.stringify({
        type: 'chat_chunk',
        content: 'Hello',
        chunk_id: 'chunk-1',
        is_final: false
      })
    });

    // Get the message handler that was registered
    const messageHandler = (mockEventSource.addEventListener as jest.Mock)
      .mock.calls.find(call => call[0] === 'message')[1];
    
    messageHandler(messageEvent);

    // Verify callback called with correct structure
    expect(mockCallback).toHaveBeenCalledWith({
      type: 'chat_chunk',
      content: 'Hello', 
      chunk_id: 'chunk-1',
      is_final: false
    });
  });

  it('should handle connection failures with reconnection', () => {
    const sessionId = 'test-session-123';
    const mockReconnect = jest.spyOn(streamingService, 'reconnect');
    
    streamingService.connectToChat(sessionId);

    // Simulate connection error
    const errorEvent = new Event('error');
    const errorHandler = (mockEventSource.addEventListener as jest.Mock)
      .mock.calls.find(call => call[0] === 'error')[1];
    
    errorHandler(errorEvent);

    // Verify reconnection attempt per research
    expect(mockReconnect).toHaveBeenCalled();
  });
});
```

## 🚫 ERROR PREVENTION CHECKLIST

### Common Frontend Test Errors (Based on SDK Gold Standards)

```typescript
const FRONTEND_TEST_ERRORS = {
  "wrong_api_response_field": {
    "error": "Using 'success' field when API returns 'status'",
    "prevention": "Always check actual backend response structure",
    "fix": "result.status not result.success"
  },
  
  "missing_required_prop": {
    "error": "Component missing required props in test",
    "prevention": "Check component PropTypes/TypeScript interface",
    "fix": "Provide all required props based on interface"
  },
  
  "incorrect_mock_structure": {
    "error": "Mock data doesn't match actual API structure",
    "prevention": "Use actual API response as mock template",
    "fix": "Update mock to match researched API contract"
  },
  
  "async_handling_error": {
    "error": "Not waiting for async operations in tests",
    "prevention": "Use waitFor, await patterns for all async operations",
    "fix": "await waitFor(() => expect(element).toBeInTheDocument())"
  }
};
```

### Pre-Flight Test Validation

```typescript
function validateFrontendTestPlan(testPlan: FrontendTestPlan): string[] {
  const issues: string[] = [];
  
  // Check 1: API contracts researched
  if (!testPlan.apiContractsResearched) {
    issues.push("API contracts not researched - check backend endpoints first");
  }
  
  // Check 2: Component interfaces defined
  if (!testPlan.componentInterfacesDefined) {
    issues.push("Component TypeScript interfaces not defined");
  }
  
  // Check 3: Mock data matches contracts
  if (!testPlan.mockDataMatchesContracts) {
    issues.push("Mock data structure doesn't match API contracts");
  }
  
  // Check 4: Async patterns handled
  if (!testPlan.asyncPatternsHandled) {
    issues.push("Async operations not properly handled in tests");
  }
  
  return issues;
}
```

## ✅ TEST EXECUTION STRATEGY

### Phase 1: Contract Definition Tests
1. **API Contract Tests**: Verify frontend types match backend responses
2. **Component Interface Tests**: Validate prop types and event handlers
3. **Service Contract Tests**: Ensure service methods match expected signatures

### Phase 2: Integration Tests  
1. **Service Integration**: Test API service with real endpoints (mocked)
2. **Component Integration**: Test components with service dependencies
3. **State Integration**: Test state management with service layer

### Phase 3: E2E Workflow Tests
1. **Gateway Management Flow**: Complete CRUD workflow
2. **Streaming Chat Flow**: Full conversation with streaming
3. **Admin Dashboard Flow**: Complete administrative tasks

### Phase 4: Error Scenario Tests
1. **Network Failure Scenarios**: Connection drops, timeouts
2. **Authentication Failures**: Session expiry, unauthorized access  
3. **Validation Failures**: Invalid inputs, missing required fields

## 📊 SUCCESS CRITERIA

### Test Quality Metrics
- [ ] **100% contract coverage**: All API endpoints tested
- [ ] **Zero mock-reality mismatches**: Mocks match actual API responses  
- [ ] **Complete error scenario coverage**: All failure modes tested
- [ ] **Async operation reliability**: No race conditions in tests

### Implementation Quality Metrics
- [ ] **Tests pass on first implementation**: TDD prevents bugs
- [ ] **Code matches contracts**: Implementation follows test contracts
- [ ] **Error handling comprehensive**: All error paths covered
- [ ] **Performance targets met**: Tests validate performance requirements

---

**Implementation Guide**: Use this TDD approach for every frontend feature
**Validation**: Each test must pass contract research checklist before implementation  
**Quality Gate**: No implementation without passing tests first
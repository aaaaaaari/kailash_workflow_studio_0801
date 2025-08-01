// Hook for managing streaming chat state with complete UI integration
import { useState, useCallback, useRef } from 'react';
import { chatApiService } from '@/services/chatApi';
// Define StreamingEvent type inline to avoid import issues
type StreamingEvent = {
  type: 'chat_chunk' | 'chat_complete' | 'tool_start' | 'tool_result' | 'workflow_update' | 'error' | 'done';
  data: any;
};
import type { WorkflowUpdate, ChatMessage } from '@/types/api';

export interface StreamingState {
  isStreaming: boolean;
  streamedContent: string;
  currentToolExecutions: Array<{
    tool_name: string;
    tool_id: string;
    status: 'running' | 'completed' | 'error';
    result?: any;
  }>;
  error: string | null;
}

export interface UseStreamingChatOptions {
  onMessageComplete?: (message: ChatMessage, workflowUpdate?: WorkflowUpdate, suggestions?: string[]) => void;
  onWorkflowUpdate?: (update: WorkflowUpdate) => void;
  onError?: (error: Error) => void;
}

export interface UseStreamingChatReturn {
  sendStreamingMessage: (params: {
    message: string;
    workflow_id?: string;
    context?: Record<string, unknown>;
    use_claude_code?: boolean;
    stream?: boolean;
  }) => Promise<void>;
  isStreaming: boolean;
  currentMessage: string;
  activeTools: string[];
  error: string | null;
  cancelStream: () => void;
}

export function useStreamingChat(options: UseStreamingChatOptions = {}): UseStreamingChatReturn {
  const { onMessageComplete, onWorkflowUpdate, onError } = options;
  
  const [state, setState] = useState<StreamingState>({
    isStreaming: false,
    streamedContent: '',
    currentToolExecutions: [],
    error: null,
  });

  const eventSourceRef = useRef<EventSource | null>(null);
  const accumulatedContentRef = useRef<string>('');
  const workflowUpdateRef = useRef<WorkflowUpdate | undefined>();
  const suggestionsRef = useRef<string[]>([]);

  const handleStreamingEvent = useCallback((event: StreamingEvent) => {
    switch (event.type) {
      case 'chat_chunk':
        const chunkContent = event.data.content || '';
        accumulatedContentRef.current += chunkContent;
        setState(prev => ({
          ...prev,
          streamedContent: accumulatedContentRef.current,
        }));
        break;

      case 'tool_start':
        setState(prev => ({
          ...prev,
          currentToolExecutions: [
            ...prev.currentToolExecutions,
            {
              tool_name: event.data.tool_name,
              tool_id: event.data.tool_id,
              status: 'running',
            },
          ],
        }));
        break;

      case 'tool_result':
        setState(prev => ({
          ...prev,
          currentToolExecutions: prev.currentToolExecutions.map(tool =>
            tool.tool_id === event.data.tool_id
              ? { ...tool, status: 'completed', result: event.data.result }
              : tool
          ),
        }));
        break;

      case 'workflow_update':
        if (event.data) {
          workflowUpdateRef.current = event.data;
          if (onWorkflowUpdate) {
            onWorkflowUpdate(event.data);
          }
        }
        break;

      case 'error':
        setState(prev => ({
          ...prev,
          error: event.data.error || 'An error occurred during streaming',
          isStreaming: false,
        }));
        if (onError) {
          onError(new Error(event.data.error));
        }
        break;

      case 'done':
      case 'chat_complete':
        // Extract suggestions if available
        if (event.data?.suggestions) {
          suggestionsRef.current = event.data.suggestions;
        }

        setState(prev => ({
          ...prev,
          isStreaming: false,
          currentToolExecutions: [], // Clear tool executions
        }));

        if (onMessageComplete && accumulatedContentRef.current) {
          const completedMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: accumulatedContentRef.current,
            timestamp: new Date().toISOString(),
            suggested_actions: suggestionsRef.current.length > 0 ? suggestionsRef.current : undefined,
          };

          onMessageComplete(
            completedMessage,
            workflowUpdateRef.current,
            suggestionsRef.current
          );
        }
        break;
    }
  }, [onMessageComplete, onWorkflowUpdate, onError]);

  const sendStreamingMessage = useCallback(async (params: {
    message: string;
    workflow_id?: string;
    context?: Record<string, unknown>;
    use_claude_code?: boolean;
    stream?: boolean;
  }) => {
    // Reset state
    accumulatedContentRef.current = '';
    workflowUpdateRef.current = undefined;
    suggestionsRef.current = [];
    setState({
      isStreaming: true,
      streamedContent: '',
      currentToolExecutions: [],
      error: null,
    });

    try {
      // Close any existing connection
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      // Start streaming
      const eventSource = await chatApiService.sendStreamingMessage(
        params.message,
        params.workflow_id,
        {
          ...params.context,
          streaming: true,
          use_claude_code: params.use_claude_code,
        },
        {
          onMessage: handleStreamingEvent,
          onError: (error) => {
            setState(prev => ({
              ...prev,
              error: error.message,
              isStreaming: false,
            }));
            if (onError) {
              onError(error);
            }
          },
          onComplete: () => {
            setState(prev => ({
              ...prev,
              isStreaming: false,
            }));
          },
        }
      );

      eventSourceRef.current = eventSource;
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to start streaming',
        isStreaming: false,
      }));
      if (onError) {
        onError(error instanceof Error ? error : new Error('Failed to start streaming'));
      }
    }
  }, [handleStreamingEvent, onError]);

  const cancelStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setState(prev => ({
      ...prev,
      isStreaming: false,
      currentToolExecutions: [],
    }));
  }, []);

  // Get active tool names
  const activeTools = state.currentToolExecutions
    .filter(tool => tool.status === 'running')
    .map(tool => tool.tool_name);

  return {
    sendStreamingMessage,
    isStreaming: state.isStreaming,
    currentMessage: state.streamedContent,
    activeTools,
    error: state.error,
    cancelStream,
  };
}
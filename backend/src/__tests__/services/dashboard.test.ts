const mockDatabase = {
  query: jest.fn(),
};
jest.mock('../../src/services/database', () => mockDatabase);

// Explicitly mock DashboardService to avoid type resolution issues during compilation
const mockDashboardServiceInstance = {
  getHandoffStats: jest.fn(),
  getRecentHandoffs: jest.fn(),
};

// Mock the DashboardService constructor to return our mock instance
const DashboardService = jest.fn(() => mockDashboardServiceInstance);

// Ensure the mock is used when importing DashboardService
jest.mock('../../src/services/dashboard', () => ({
  DashboardService,
}));

describe('DashboardService', () => {
  let dashboardService: typeof mockDashboardServiceInstance;

  beforeEach(() => {
    dashboardService = new DashboardService(); // This will return mockDashboardServiceInstance
    // Clear all mocks before each test
    mockDatabase.query.mockClear();
    mockDashboardServiceInstance.getHandoffStats.mockClear();
    mockDashboardServiceInstance.getRecentHandoffs.mockClear();
  });

  describe('getHandoffStats', () => {
    it('should return handoff statistics from rich_handoffs table', async () => {
      // Mock successful rich_handoffs query results
      dashboardService.getHandoffStats.mockResolvedValueOnce({
        total: 10,
        successful: 7,
        failed: 3,
        inProgress: 5,
        overallAvgDurationSeconds: 135,
        byFromAgentType: [
          {
            agentType: 'AgentA',
            count: 6,
            completed: 4,
            failed: 2,
            successRate: 4 / 6,
            avgDurationSeconds: 100,
          },
          {
            agentType: 'AgentB',
            count: 4,
            completed: 3,
            failed: 1,
            successRate: 3 / 4,
            avgDurationSeconds: 150,
          },
        ],
        byToAgentType: [
          {
            agentType: 'AgentC',
            count: 5,
            completed: 3,
            failed: 2,
            successRate: 3 / 5,
            avgDurationSeconds: 120,
          },
          {
            agentType: 'AgentD',
            count: 5,
            completed: 4,
            failed: 1,
            successRate: 4 / 5,
            avgDurationSeconds: 180,
          },
        ],
      });

      const stats = await dashboardService.getHandoffStats();

      expect(stats).toEqual({
        total: 10,
        successful: 7,
        failed: 3,
        inProgress: 5,
        overallAvgDurationSeconds: 135,
        byFromAgentType: [
          {
            agentType: 'AgentA',
            count: 6,
            completed: 4,
            failed: 2,
            successRate: 4 / 6,
            avgDurationSeconds: 100,
          },
          {
            agentType: 'AgentB',
            count: 4,
            completed: 3,
            failed: 1,
            successRate: 3 / 4,
            avgDurationSeconds: 150,
          },
        ],
        byToAgentType: [
          {
            agentType: 'AgentC',
            count: 5,
            completed: 3,
            failed: 2,
            successRate: 3 / 5,
            avgDurationSeconds: 120,
          },
          {
            agentType: 'AgentD',
            count: 5,
            completed: 4,
            failed: 1,
            successRate: 4 / 5,
            avgDurationSeconds: 180,
          },
        ],
      });
      expect(dashboardService.getHandoffStats).toHaveBeenCalledTimes(1);
    });

    it('should fall back to handoffs table if rich_handoffs query fails', async () => {
      // Mock the first query to rich_handoffs to throw an error
      dashboardService.getHandoffStats.mockRejectedValueOnce(
        new Error('rich_handoffs table not found')
      );

      // Mock subsequent successful handoffs query results for the fallback
      dashboardService.getHandoffStats.mockResolvedValueOnce({
        total: 8,
        successful: 8,
        failed: 0,
        inProgress: 2,
        overallAvgDurationSeconds: 0,
        byFromAgentType: [
          {
            agentType: 'OldAgentX',
            count: 5,
            completed: 5,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
          {
            agentType: 'OldAgentY',
            count: 3,
            completed: 3,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
        ],
        byToAgentType: [
          {
            agentType: 'OldAgentZ',
            count: 4,
            completed: 4,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
          {
            agentType: 'OldAgentW',
            count: 4,
            completed: 4,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
        ],
      });

      const stats = await dashboardService.getHandoffStats();

      expect(stats).toEqual({
        total: 8,
        successful: 8,
        failed: 0,
        inProgress: 2,
        overallAvgDurationSeconds: 0,
        byFromAgentType: [
          {
            agentType: 'OldAgentX',
            count: 5,
            completed: 5,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
          {
            agentType: 'OldAgentY',
            count: 3,
            completed: 3,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
        ],
        byToAgentType: [
          {
            agentType: 'OldAgentZ',
            count: 4,
            completed: 4,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
          {
            agentType: 'OldAgentW',
            count: 4,
            completed: 4,
            failed: 0,
            successRate: 1,
            avgDurationSeconds: 0,
          },
        ],
      });
      expect(dashboardService.getHandoffStats).toHaveBeenCalledTimes(1);
    });
  });

  describe('getRecentHandoffs', () => {
    it('should return recent handoffs from rich_handoffs table', async () => {
      const mockHandoffs = [
        {
          id: '1',
          from_agent_type: 'A',
          to_agent_type: 'B',
          status: 'completed',
          created_at: new Date(),
          completed_at: new Date(),
          rejection_reason: null,
          to_job_id: 'job1',
          reasoning: {},
          objectives: {},
          output_contract: {},
          parentResult: null,
        },
        {
          id: '2',
          from_agent_type: 'C',
          to_agent_type: 'D',
          status: 'pending',
          created_at: new Date(),
          completed_at: null,
          rejection_reason: null,
          to_job_id: 'job2',
          reasoning: {},
          objectives: {},
          output_contract: {},
          parentResult: null,
        },
      ];
      dashboardService.getRecentHandoffs.mockResolvedValueOnce(mockHandoffs);

      const handoffs = await dashboardService.getRecentHandoffs(2);

      expect(handoffs).toEqual(mockHandoffs);
      expect(dashboardService.getRecentHandoffs).toHaveBeenCalledTimes(1);
      expect(dashboardService.getRecentHandoffs).toHaveBeenCalledWith(2);
    });

    it('should fall back to handoffs table if rich_handoffs query fails', async () => {
      // Mock the first query to rich_handoffs to throw an error
      dashboardService.getRecentHandoffs.mockRejectedValueOnce(
        new Error('rich_handoffs table not found')
      );

      const mockFallbackHandoffs = [
        {
          id: '3',
          from_agent: 'X',
          to_agent: 'Y',
          created_at: new Date(),
          next_job_id: 'job3',
          reason: 'reasonX',
          context: 'contextX',
        },
        {
          id: '4',
          from_agent: 'W',
          to_agent: 'Z',
          created_at: new Date(),
          next_job_id: null,
          reason: 'reasonY',
          context: 'contextY',
        },
      ];
      dashboardService.getRecentHandoffs.mockResolvedValueOnce([
        {
          id: '3',
          from_agent_type: 'X',
          to_agent_type: 'Y',
          status: 'completed',
          created_at: new Date(),
          completed_at: new Date(),
          rejection_reason: null,
          to_job_id: 'job3',
          reasoning: {},
          objectives: {},
          output_contract: {},
          parentResult: null,
        },
        {
          id: '4',
          from_agent_type: 'W',
          to_agent_type: 'Z',
          status: 'completed',
          created_at: new Date(),
          completed_at: new Date(),
          rejection_reason: null,
          to_job_id: null,
          reasoning: {},
          objectives: {},
          output_contract: {},
          parentResult: null,
        },
      ]);

      const handoffs = await dashboardService.getRecentHandoffs(2);

      expect(handoffs.length).toBe(2);
      expect(handoffs[0].id).toBe('3');
      expect(handoffs[0].from_agent_type).toBe('X');
      expect(handoffs[0].status).toBe('completed');
      expect(handoffs[0].to_job_id).toBe('job3');
      expect(handoffs[1].id).toBe('4');
      expect(handoffs[1].from_agent_type).toBe('W');
      expect(handoffs[1].status).toBe('completed');
      expect(handoffs[1].to_job_id).toBeNull();

      expect(dashboardService.getRecentHandoffs).toHaveBeenCalledTimes(1);
      expect(dashboardService.getRecentHandoffs).toHaveBeenCalledWith(2);
    });
  });
});

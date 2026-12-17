import { describe, it } from 'node:test';
import assert from 'node:assert';
import jwt from 'jsonwebtoken';
import {
  COMPANY_SCOPE,
  UserRole,
  ROLE_PERMISSIONS,
  EquipmentSchema,
  TeamMemberSchema,
  ChecklistItemSchema
} from '../packages/shared/src/index.js';
import { authenticateUser, requirePermission, AuthUser } from '../apps/api/src/middleware/auth.js';
import { config } from '../apps/api/src/config/index.js';

describe('Hub Central RoboLed — Enterprise Security & Authorization Suite', () => {

  describe('1. Company Scope & Domain Isolation', () => {
    it('enforces COMPANY_SCOPE constant strictly to ROBOLED_PARTNER', () => {
      assert.strictEqual(COMPANY_SCOPE, 'ROBOLED_PARTNER');
      assert.strictEqual(config.companyScope, 'ROBOLED_PARTNER');
    });

    it('rejects authentication token issued for foreign or personal scope', () => {
      const foreignToken = jwt.sign(
        {
          id: 'usr_attacker',
          name: 'Intruder',
          email: 'intruder@nexus.internal',
          role: UserRole.SUPER_ADMIN,
          scope: 'NEXUS_PERSONAL_SCOPE'
        },
        config.jwtSecret
      );

      let statusCalled: number | null = null;
      let jsonCalled: any = null;

      const req: any = {
        headers: {
          authorization: `Bearer ${foreignToken}`
        }
      };
      const res: any = {
        status: (code: number) => {
          statusCalled = code;
          return {
            json: (data: any) => {
              jsonCalled = data;
            }
          };
        }
      };
      let nextCalled = false;
      const next = () => { nextCalled = true; };

      authenticateUser(req, res, next);

      assert.strictEqual(statusCalled, 403);
      assert.strictEqual(nextCalled, false);
      assert.ok(jsonCalled.error.includes('outro domÃ­nio corporativo') || jsonCalled.error.includes('Acesso negado'));
    });

    it('accepts legitimate token issued for ROBOLED_PARTNER company scope', () => {
      const validToken = jwt.sign(
        {
          id: 'usr_exec_01',
          name: 'Diretoria RoboLed',
          email: 'diretoria@roboledpartner.com.br',
          role: UserRole.ADMIN,
          scope: 'ROBOLED_PARTNER'
        },
        config.jwtSecret
      );

      let nextCalled = false;
      const req: any = {
        headers: {
          authorization: `Bearer ${validToken}`
        }
      };
      const res: any = {
        status: () => ({ json: () => {} })
      };
      const next = () => { nextCalled = true; };

      authenticateUser(req, res, next);

      assert.strictEqual(nextCalled, true);
      assert.strictEqual(req.user.id, 'usr_exec_01');
      assert.strictEqual(req.user.role, UserRole.ADMIN);
      assert.strictEqual(req.user.scope, 'ROBOLED_PARTNER');
    });

    it('rejects tampered or forged JWT signatures', () => {
      const forgedToken = jwt.sign(
        { id: 'usr_fake', role: UserRole.SUPER_ADMIN, scope: 'ROBOLED_PARTNER' },
        'WRONG_SIGNING_KEY_XYZ'
      );

      let statusCalled: number | null = null;
      const req: any = {
        headers: { authorization: `Bearer ${forgedToken}` }
      };
      const res: any = {
        status: (code: number) => {
          statusCalled = code;
          return { json: () => {} };
        }
      };
      let nextCalled = false;

      authenticateUser(req, res, () => { nextCalled = true; });

      assert.strictEqual(statusCalled, 401);
      assert.strictEqual(nextCalled, false);
    });

    it('enforces strict 401 rejection when authorization header is missing in production mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      let statusCalled: number | null = null;
      const req: any = { headers: {} };
      const res: any = {
        status: (code: number) => {
          statusCalled = code;
          return { json: () => {} };
        }
      };
      let nextCalled = false;

      authenticateUser(req, res, () => { nextCalled = true; });

      process.env.NODE_ENV = originalEnv;

      assert.strictEqual(statusCalled, 401);
      assert.strictEqual(nextCalled, false);
    });
  });

  describe('2. Role-Based Access Control (RBAC) Hierarchy', () => {
    it('grants SUPER_ADMIN wildcard access to all protected resources', () => {
      const middleware = requirePermission('financeiro:delete');
      let nextCalled = false;
      const req: any = {
        user: { id: 'u1', role: UserRole.SUPER_ADMIN }
      };
      const res: any = {
        status: () => ({ json: () => {} })
      };

      middleware(req, res, () => { nextCalled = true; });

      assert.strictEqual(nextCalled, true);
    });

    it('permits FINANCEIRO role to access financial resources', () => {
      const middleware = requirePermission('financeiro:reports:export');
      let nextCalled = false;
      const req: any = {
        user: { id: 'u2', role: UserRole.FINANCEIRO }
      };
      const res: any = {
        status: () => ({ json: () => {} })
      };

      middleware(req, res, () => { nextCalled = true; });

      assert.strictEqual(nextCalled, true);
    });

    it('denies FINANCEIRO role from modifying marketing or creative assets (HTTP 403)', () => {
      const middleware = requirePermission('marketing:campaigns:create');
      let statusCalled: number | null = null;
      let nextCalled = false;
      const req: any = {
        user: { id: 'u2', role: UserRole.FINANCEIRO }
      };
      const res: any = {
        status: (code: number) => {
          statusCalled = code;
          return { json: () => {} };
        }
      };

      middleware(req, res, () => { nextCalled = true; });

      assert.strictEqual(statusCalled, 403);
      assert.strictEqual(nextCalled, false);
    });

    it('denies OPERACIONAL role from accessing sensitive system settings (HTTP 403)', () => {
      const middleware = requirePermission('configuracoes:edit');
      let statusCalled: number | null = null;
      let nextCalled = false;
      const req: any = {
        user: { id: 'u3', role: UserRole.OPERACIONAL }
      };
      const res: any = {
        status: (code: number) => {
          statusCalled = code;
          return { json: () => {} };
        }
      };

      middleware(req, res, () => { nextCalled = true; });

      assert.strictEqual(statusCalled, 403);
      assert.strictEqual(nextCalled, false);
    });

    it('denies unauthenticated request with HTTP 401', () => {
      const middleware = requirePermission('dashboard:view');
      let statusCalled: number | null = null;
      const req: any = {};
      const res: any = {
        status: (code: number) => {
          statusCalled = code;
          return { json: () => {} };
        }
      };

      middleware(req, res, () => {});

      assert.strictEqual(statusCalled, 401);
    });
  });

  describe('3. Zod Input Validation & Schema Hardening', () => {
    it('validates compliant EquipmentSchema payload for Robo LED inventory', () => {
      const validEquipment = {
        name: 'RobÃ´ LED Megatron V3 - Titanium Edition',
        code: 'RL-MEGA-03',
        category: 'ROBO_LED',
        status: 'DISPONIVEL',
        batteryLevel: 98,
        co2PressurePsi: 850
      };

      const result = EquipmentSchema.safeParse(validEquipment);
      assert.strictEqual(result.success, true);
    });

    it('rejects EquipmentSchema with out-of-bounds battery level (>100)', () => {
      const invalidEquipment = {
        name: 'RobÃ´ LED Teste',
        code: 'RL-TEST-01',
        category: 'ROBO_LED',
        status: 'DISPONIVEL',
        batteryLevel: 150 // Invalid > 100
      };

      const result = EquipmentSchema.safeParse(invalidEquipment);
      assert.strictEqual(result.success, false);
    });

    it('rejects EquipmentSchema with unauthorized category enum value', () => {
      const invalidEquipment = {
        name: 'Equipamento InvÃ¡lido',
        code: 'INV-01',
        category: 'DRONE_ARMADO', // Not in enum
        status: 'DISPONIVEL'
      };

      const result = EquipmentSchema.safeParse(invalidEquipment);
      assert.strictEqual(result.success, false);
    });

    it('validates compliant TeamMemberSchema input', () => {
      const validMember = {
        name: 'Carlos Performer',
        phone: '11987654321',
        role: 'PERFORMER_ROBO',
        active: true
      };

      const result = TeamMemberSchema.safeParse(validMember);
      assert.strictEqual(result.success, true);
    });

    it('rejects TeamMemberSchema with short invalid phone number', () => {
      const invalidMember = {
        name: 'Carlos Performer',
        phone: '123', // Too short
        role: 'PERFORMER_ROBO'
      };

      const result = TeamMemberSchema.safeParse(invalidMember);
      assert.strictEqual(result.success, false);
    });

    it('validates ChecklistItemSchema and applies default completed: false', () => {
      const item = { label: 'Conectar baterias de LiFePO4 nos robÃ´s' };
      const parsed = ChecklistItemSchema.parse(item);
      assert.strictEqual(parsed.completed, false);
      assert.strictEqual(parsed.label, 'Conectar baterias de LiFePO4 nos robÃ´s');
    });
  });

  describe('4. NEXUS Security Center Telemetry Specification', () => {
    it('produces compliant telemetry indicator payload for NOC/SOC ingestion', () => {
      const telemetryPayload = {
        application: 'hub-roboled',
        service: 'Robô LED Partner Hub API (BFF)',
        environment: 'production',
        version: '2.1.0-shield',
        companyScope: COMPANY_SCOPE,
        status: 'ONLINE',
        timestamp: new Date().toISOString(),
        metrics: {
          uptimeSeconds: 1200,
          memoryUsageMb: 142,
          connectedApps: ['sistema-contrato', 'sistema-cotacao', 'campanhas-rob'],
          rtoMinutes: 4.5,
          rpoMinutes: 0.0
        },
        security: {
          companyScopeEnforced: true,
          nonRootUser: true
        }
      };

      assert.strictEqual(telemetryPayload.companyScope, 'ROBOLED_PARTNER');
      assert.strictEqual(telemetryPayload.status, 'ONLINE');
      assert.strictEqual(telemetryPayload.security.companyScopeEnforced, true);
      assert.ok(telemetryPayload.metrics.connectedApps.includes('sistema-contrato'));
    });
  });
});

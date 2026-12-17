import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { UserRole, ROLE_PERMISSIONS } from '@roboled/shared';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  scope: string; // ROBOLED_PARTNER
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const authenticateUser = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  // Strict Production Guard: Demo/fallback authentication is strictly forbidden in production,
  // regardless of environment flags, misconfigurations, or development settings.
  if (!authHeader) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(401).json({ error: 'Token de autenticação obrigatório em produção' });
    }
    if (process.env.ALLOW_DEMO_AUTH !== 'true') {
      return res.status(401).json({ error: 'Token de autenticação ausente' });
    }
    req.user = {
      id: 'usr_dev_local',
      name: 'Desenvolvedor Local',
      email: 'dev@roboledpartner.com.br',
      role: UserRole.SUPER_ADMIN,
      scope: config.companyScope
    };
    return next();
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Token de autenticação ausente' });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthUser;
    
    // Strict Scope Security Check
    if (decoded.scope && decoded.scope !== config.companyScope) {
      return res.status(403).json({ error: 'Acesso negado: token de outro domínio corporativo' });
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token de autenticação inválido ou expirado' });
  }
};

export const requirePermission = (requiredPermission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    const userRole = req.user.role;
    const permissions = ROLE_PERMISSIONS[userRole] || [];

    const hasAccess = permissions.some((p) => {
      if (p === '*' || p === requiredPermission) return true;
      if (p.endsWith(':*')) {
        const prefix = p.slice(0, -1); // e.g. 'financeiro:'
        return requiredPermission.startsWith(prefix);
      }
      return false;
    });

    if (hasAccess) {
      return next();
    }

    return res.status(403).json({ 
      error: `Permissão insuficiente. Requer: ${requiredPermission}`,
      userRole 
    });
  };
};

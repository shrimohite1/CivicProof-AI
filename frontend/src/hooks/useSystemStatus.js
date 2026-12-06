import { useAuth } from '../contexts/AuthContext.jsx';

export function useSystemStatus() {
  const { systemMode, refreshSystemStatus } = useAuth();
  return { systemMode, refreshSystemStatus };
}

import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';

export function useReports(initialParams = {}) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [params, setParams] = useState(initialParams);

  const fetchReports = useCallback(
    async (overrideParams) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.getReports(overrideParams || params);
        setReports(res.reports || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [params]
  );

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return {
    reports,
    loading,
    error,
    params,
    setParams,
    refetch: fetchReports,
  };
}

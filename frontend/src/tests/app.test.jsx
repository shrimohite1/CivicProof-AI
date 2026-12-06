import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AIAnalysisCard } from '../components/AIAnalysisCard.jsx';
import { PriorityBreakdown } from '../components/PriorityBreakdown.jsx';
import { DuplicateAlertPanel } from '../components/DuplicateAlertPanel.jsx';
import { ResolutionVerificationPanel } from '../components/ResolutionVerificationPanel.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { ReportIssuePage } from '../pages/ReportIssuePage.jsx';
import { api } from '../services/api.js';

// Mock LeafletMap to avoid canvas/DOM map tile errors in jsdom
vi.mock('../components/LeafletMap.jsx', () => ({
  LeafletMap: ({ pickedCoords }) => (
    <div data-testid="mock-leaflet-map" role="region" aria-label="Mock map">
      {pickedCoords ? `${pickedCoords.lat},${pickedCoords.lng}` : 'view'}
    </div>
  ),
}));

const mockUseAuth = vi.fn();
vi.mock('../contexts/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('CivicProof AI Core Components & Critical Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockUseAuth.mockReturnValue({
      user: { uid: 'u1', name: 'Demo Citizen', email: 'citizen@civicproof.demo', role: 'citizen' },
      systemMode: { isDemoMode: true, aiMode: 'deterministic-fallback' },
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      isAdmin: false,
    });
  });

  it('AIAnalysisCard clearly displays estimate badge, confidence, and disclaimer', () => {
    render(
      <AIAnalysisCard
        analysis={{
          detectedIssue: 'Potholes & Roads — Deep crater',
          suggestedCategory: 'Potholes & Roads',
          estimatedSeverity: 'High',
          confidenceScore: 0.86,
          visualEvidence: 'Surface fracture visible',
          summary: 'Severe pavement hazard at transit bay.',
          recommendedNextAction: 'Dispatch asphalt patching crew.',
          isFallback: true,
          analysisSource: 'Deterministic Rule-Based Fallback',
          disclaimer: 'Automated estimate only; requires human review.',
        }}
      />
    );

    expect(screen.getByText(/AI Issue Analysis \(Automated Estimate\)/i)).toBeInTheDocument();
    expect(screen.getByText('Fallback Estimate')).toBeInTheDocument();
    expect(screen.getByText('86%')).toBeInTheDocument();
    expect(screen.getByText(/Automated estimate only; requires human review/i)).toBeInTheDocument();
  });

  it('PriorityBreakdown renders score, reasons, and non-official assessment disclaimer', () => {
    render(
      <PriorityBreakdown
        priority={{
          priorityScore: 84,
          priorityLevel: 'Critical',
          reasons: [
            { factor: 'Estimated Severity', points: 40, maxPoints: 40, detail: 'Critical' },
            { factor: 'Corroborating Duplicates', points: 16, maxPoints: 24, detail: '2 nearby' },
          ],
          disclaimer: 'Does not represent an official government assessment.',
        }}
      />
    );

    expect(screen.getByText('84')).toBeInTheDocument();
    expect(screen.getByText('Estimated Severity')).toBeInTheDocument();
    expect(screen.getByText('+40 / 40 pts')).toBeInTheDocument();
    expect(screen.getByText(/Does not represent an official government assessment/i)).toBeInTheDocument();
  });

  it('DuplicateAlertPanel exposes Confirm/Dismiss only to admins', async () => {
    const onDecision = vi.fn();
    const candidates = [
      {
        targetReportId: 'REP-2026-1001',
        targetTitle: 'Bus bay crater',
        targetStatus: 'In Progress',
        distanceMeters: 18,
        locationScore: 1,
        categoryScore: 1,
        textScore: 0.72,
        imageScore: 0.8,
        overallScore: 0.88,
        matchConfidence: 'High',
        reviewStatus: 'Pending Admin Review',
      },
    ];

    const { rerender } = render(
      <MemoryRouter>
        <DuplicateAlertPanel potentialDuplicates={candidates} isAdmin={false} />
      </MemoryRouter>
    );
    expect(screen.queryByRole('button', { name: /confirm & group duplicate/i })).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <DuplicateAlertPanel
          potentialDuplicates={candidates}
          isAdmin={true}
          onReviewDecision={onDecision}
        />
      </MemoryRouter>
    );

    const confirmBtn = screen.getByRole('button', { name: /confirm & group duplicate/i });
    await userEvent.click(confirmBtn);
    expect(onDecision).toHaveBeenCalledWith('REP-2026-1001', 'confirm');
  });

  it('ResolutionVerificationPanel validates missing after-image with accessible alert', async () => {
    render(
      <ResolutionVerificationPanel
        report={{ reportId: 'REP-2026-1001', status: 'In Progress' }}
        evidenceList={[]}
        isAdmin={true}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /run ai comparison & save evidence/i }));
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/after repair/i);
  });

  it('LoginPage has accessible labels and supports Demo Citizen login', async () => {
    const loginMock = vi.fn().mockResolvedValue({ role: 'citizen' });
    mockUseAuth.mockReturnValue({
      systemMode: { isDemoMode: true },
      login: loginMock,
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Dashboard Target</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/email address/i)).toHaveAttribute('id', 'login-email');
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('id', 'login-password');

    await userEvent.click(screen.getByRole('button', { name: /demo citizen/i }));
    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('citizen@civicproof.demo', 'CitizenDemo!2026');
    });
    expect(await screen.findByText('Dashboard Target')).toBeInTheDocument();
  });

  it('ReportIssuePage labels all controls accessibly and displays AI + Duplicate results on submit', async () => {
    vi.spyOn(api, 'createReport').mockResolvedValue({
      report: {
        reportId: 'REP-2026-9999',
        status: 'Submitted',
        duplicateGroupId: null,
      },
      aiAnalysis: {
        detectedIssue: 'Potholes & Roads — Bus bay pothole',
        suggestedCategory: 'Potholes & Roads',
        estimatedSeverity: 'High',
        confidenceScore: 0.85,
        visualEvidence: 'Image verified',
        summary: 'Hazard near transit hub.',
        recommendedNextAction: 'Patch asphalt.',
        isFallback: true,
        analysisSource: 'Deterministic Rule-Based Fallback',
        disclaimer: 'Automated estimate only.',
      },
      potentialDuplicates: [
        {
          targetReportId: 'REP-2026-1001',
          targetTitle: 'Existing bus bay pothole',
          targetStatus: 'In Progress',
          distanceMeters: 22,
          locationScore: 1,
          categoryScore: 1,
          textScore: 0.65,
          imageScore: 0,
          overallScore: 0.78,
          matchConfidence: 'High',
          reviewStatus: 'Pending Admin Review',
        },
      ],
      priorityBreakdown: {
        priorityScore: 72,
        priorityLevel: 'High',
        reasons: [{ factor: 'Estimated Severity', points: 30, maxPoints: 40, detail: 'High' }],
        disclaimer: 'Automated triage score only.',
      },
    });

    render(
      <MemoryRouter>
        <ReportIssuePage />
      </MemoryRouter>
    );

    const fileInput = document.getElementById('report-image');
    expect(fileInput).toBeInTheDocument();
    expect(fileInput).not.toHaveClass('hidden');
    expect(fileInput).toHaveClass('sr-only');

    await userEvent.type(
      screen.getByLabelText(/issue title/i),
      'Deep bus bay crater near Central Transit'
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/issue category/i),
      'Potholes & Roads'
    );
    await userEvent.type(
      screen.getByLabelText(/detailed description/i),
      'Vehicles are swerving around a deep pothole at the southbound boarding platform.'
    );

    await userEvent.click(screen.getByRole('button', { name: /submit report & analyze/i }));

    expect(await screen.findByText(/Report Submitted & Analyzed \(REP-2026-9999\)/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Issue Analysis \(Automated Estimate\)/i)).toBeInTheDocument();
    expect(screen.getByText('72')).toBeInTheDocument();
    expect(screen.getByText('Existing bus bay pothole')).toBeInTheDocument();
  });
});

import CompaniesTab from './CompaniesTab';

export default function CompaniesPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
          Companies
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Track company-role opportunities and application metrics
        </p>
      </div>

      <CompaniesTab />
    </div>
  );
}
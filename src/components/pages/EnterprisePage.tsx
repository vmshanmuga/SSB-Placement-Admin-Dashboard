export default function EnterprisePage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
          Enterprise
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Enterprise partnerships and bulk recruitment management
        </p>
      </div>

      <div
        className="p-8 rounded-lg border-2 border-dashed text-center"
        style={{ borderColor: 'var(--border)' }}
      >
        <div
          className="w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          <span className="text-white text-xl">🏛️</span>
        </div>
        <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
          Enterprise Management
        </h3>
        <p style={{ color: 'var(--text-secondary)' }}>
          Enterprise partnership functionality will be implemented here
        </p>
      </div>
    </div>
  );
}
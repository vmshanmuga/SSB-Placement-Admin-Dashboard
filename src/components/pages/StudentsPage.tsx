import StudentsTab from './StudentsTab';

export default function StudentsPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
          Students
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Manage student profiles and placement records
        </p>
      </div>

      <StudentsTab />
    </div>
  );
}
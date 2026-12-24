import { useEffect, useState } from 'react';
import { fetchAdminTrainers, assignTrainerBranches, fetchDepartments } from '../../api/adminAPIservice';
import { Check } from 'lucide-react';
import { PageHeader, Panel, Button as UiButton, Badge, Skeleton, EmptyState } from '../../components/ui';

export default function TrainerBranchAssignment() {
  const [trainers, setTrainers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null); // trainer id being saved
  const [message, setMessage] = useState({ id: null, text: '', error: false });

  useEffect(() => {
    const load = async () => {
      const [tRes, dRes] = await Promise.all([fetchAdminTrainers(), fetchDepartments()]);
      if (tRes.success) setTrainers(tRes.data);
      if (dRes.success) setDepartments(dRes.data);
      setLoading(false);
    };
    load();
  }, []);

  const toggleDept = (trainer, dept) => {
    setTrainers(prev =>
      prev.map(t => {
        if (t.id !== trainer.id) return t;
        const current = t.assigned_departments || [];
        const updated = current.includes(dept)
          ? current.filter(d => d !== dept)
          : [...current, dept];
        return { ...t, assigned_departments: updated };
      })
    );
  };

  const save = async (trainer) => {
    setSaving(trainer.id);
    const res = await assignTrainerBranches(trainer.id, trainer.assigned_departments);
    setMessage({
      id: trainer.id,
      text: res.success ? 'Saved successfully.' : 'Failed to save.',
      error: !res.success,
    });
    setSaving(null);
    setTimeout(() => setMessage({ id: null, text: '', error: false }), 3000);
  };

  return (
    <div className="ui-scope ui:mx-auto ui:max-w-[960px]">
      <PageHeader
        title="Trainer Branch Assignment"
        description="Select which branches each trainer can view. When branches are assigned, the trainer sees trainees and reports from those branches only. If none are assigned, they see their own department by default."
      />

      {loading ? (
        <div className="ui:flex ui:flex-col ui:gap-4" aria-label="Loading trainers…">
          {[0, 1].map((i) => <Skeleton key={i} className="ui:h-40 ui:w-full" />)}
        </div>
      ) : trainers.length === 0 ? (
        <Panel><EmptyState title="No trainers found." /></Panel>
      ) : (
        <div className="ui:flex ui:flex-col ui:gap-4">
          {trainers.map(trainer => {
            const assigned = trainer.assigned_departments || [];
            return (
              <Panel
                key={trainer.id}
                as="article"
                title={trainer.name || trainer.username}
                description={<>@{trainer.username} · Own dept: <strong className="ui:font-semibold">{trainer.department || '—'}</strong></>}
              >
                <div className="ui:p-5">
                  <fieldset>
                    <legend className="ui:mb-2.5 ui:text-[12.5px] ui:font-medium ui:text-muted">Branches</legend>
                    <div className="ui:flex ui:flex-wrap ui:gap-2">
                      {departments.map(dept => {
                        const val = dept.value ?? dept;
                        const label = dept.label ?? dept;
                        const checked = assigned.includes(val);
                        return (
                          <label
                            key={val}
                            className={`ui:inline-flex ui:cursor-pointer ui:select-none ui:items-center ui:gap-1.5 ui:rounded-full ui:border ui:px-3 ui:py-1.5 ui:text-[13px] ui:transition-colors ui:has-[:focus-visible]:ring-[3px] ui:has-[:focus-visible]:ring-primary/30 ${
                              checked
                                ? "ui:border-primary ui:bg-primary-soft ui:font-semibold ui:text-primary-text"
                                : "ui:border-line-strong ui:bg-surface ui:text-fg ui:hover:bg-hover"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDept(trainer, val)}
                              className="ui:sr-only"
                            />
                            {checked && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                            {label}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <div className="ui:flex ui:flex-wrap ui:items-center ui:gap-3 ui:border-t ui:border-line ui:px-5 ui:py-3">
                  <UiButton variant="primary" size="sm" onClick={() => save(trainer)} disabled={saving === trainer.id}>
                    {saving === trainer.id ? 'Saving…' : 'Save'}
                  </UiButton>

                  {assigned.length === 0 && (
                    <Badge tone="warning">No branches assigned — using own department</Badge>
                  )}
                  {assigned.length > 0 && (
                    <Badge tone="success">{trainer.assigned_departments.length} branch(es) assigned</Badge>
                  )}

                  {message.id === trainer.id && (
                    <span role="status" className={`ui:text-[12.5px] ui:font-medium ${message.error ? 'ui:text-danger-text' : 'ui:text-success-text'}`}>
                      {message.text}
                    </span>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}

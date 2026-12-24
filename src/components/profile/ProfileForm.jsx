import PropTypes from "prop-types";
import { Briefcase, Building2, Camera, CheckCircle2, IdCard, Loader2, UserRound, X } from "lucide-react";
import { PageHeader, Panel, Button, Skeleton, fieldClass } from "../ui";

/* Presentational edit-profile form shared by the trainee and trainer screens.
   All state and API calls stay in the screen components. */

function Alert({ tone, children, onClose }) {
  const tones = {
    danger: "ui:border-danger/30 ui:bg-danger-soft ui:text-danger-text",
    success: "ui:border-success/30 ui:bg-success-soft ui:text-success-text",
  };
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`ui:mb-5 ui:flex ui:items-start ui:gap-3 ui:rounded-control ui:border ui:px-4 ui:py-2.5 ui:text-[13.5px] ui:font-medium ${tones[tone]}`}
    >
      <div className="ui:min-w-0 ui:flex-1 ui:break-words">{children}</div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="ui:-mr-1 ui:grid ui:size-6 ui:shrink-0 ui:place-items-center ui:rounded-full ui:hover:bg-black/5">
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

function Label({ htmlFor, icon: Icon, children }) {
  return (
    <label htmlFor={htmlFor} className="ui:mb-1.5 ui:flex ui:items-center ui:gap-1.5 ui:text-[13px] ui:font-medium ui:text-fg">
      {Icon && <Icon size={14} aria-hidden="true" className="ui:text-muted" />}
      {children}
    </label>
  );
}

export function ProfileLoading() {
  return (
    <div className="ui-scope" role="status" aria-label="Loading profile...">
      <PageHeader title="Edit Profile" />
      <Panel bodyClassName="ui:flex ui:flex-col ui:gap-4 ui:p-6">
        <Skeleton className="ui:mx-auto ui:size-[120px] ui:rounded-full" />
        <Skeleton className="ui:h-10" />
        <Skeleton className="ui:h-10" />
        <Skeleton className="ui:h-10" />
      </Panel>
    </div>
  );
}

export default function ProfileForm({
  error,
  success,
  onDismissError,
  onDismissSuccess,
  onSubmit,
  previewImage,
  previewAlt = "Profile",
  initial,
  showRemove,
  onRemoveImage,
  fileInputId = "profile-picture-input",
  accept,
  onFileChange,
  values,
  onChange,
  maxLength,
  employeeId,
  onCancel,
  cancelDisabled,
  saving,
}) {
  const text = (name, label, icon, placeholder, required) => (
    <div>
      <Label htmlFor={`pf-${name}`} icon={icon}>
        {label} {required && <span className="ui:text-danger-text" aria-hidden="true">*</span>}
      </Label>
      <input
        id={`pf-${name}`}
        type="text"
        name={name}
        className={fieldClass}
        value={values[name]}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
      />
    </div>
  );

  return (
    <div className="ui-scope">
      <PageHeader title="Edit Profile" description="Update your name, department, designation and photo." />

      <Panel className="ui:max-w-3xl" bodyClassName="ui:p-6">
        {error && <Alert tone="danger" onClose={onDismissError}>{error}</Alert>}
        {success && <Alert tone="success" onClose={onDismissSuccess}>{success}</Alert>}

        <form onSubmit={onSubmit}>
          {/* Profile Picture */}
          <div className="ui:flex ui:flex-col ui:items-center ui:gap-5 ui:border-b ui:border-line ui:pb-6 ui:sm:flex-row ui:sm:items-center">
            <div className="ui:relative ui:shrink-0">
              {previewImage ? (
                <img
                  src={previewImage}
                  alt={previewAlt}
                  className="ui:size-[120px] ui:rounded-full ui:object-cover ui:ring-4 ui:ring-line"
                />
              ) : (
                <div aria-hidden="true" className="ui:grid ui:size-[120px] ui:place-items-center ui:rounded-full ui:bg-primary ui:text-[44px] ui:font-bold ui:text-on-primary">
                  {initial}
                </div>
              )}
              {previewImage && showRemove && (
                <button
                  type="button"
                  onClick={onRemoveImage}
                  aria-label="Remove selected image"
                  className="ui:absolute ui:right-0 ui:top-0 ui:grid ui:size-8 ui:place-items-center ui:rounded-full ui:bg-danger ui:text-white ui:shadow-card ui:ring-2 ui:ring-surface"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="ui:w-full ui:min-w-0">
              <Label htmlFor={fileInputId} icon={Camera}>Profile Picture</Label>
              <input
                id={fileInputId}
                type="file"
                accept={accept}
                onChange={onFileChange}
                className="ui:block ui:w-full ui:text-[13px] ui:text-muted ui:file:mr-3 ui:file:h-9 ui:file:cursor-pointer ui:file:rounded-control ui:file:border ui:file:border-line-strong ui:file:bg-surface ui:file:px-3 ui:file:text-[13px] ui:file:font-medium ui:file:text-fg"
              />
              <p className="ui:mt-1.5 ui:text-[12px] ui:text-muted">Upload an image (JPG, PNG, GIF). Max size: 5MB</p>
            </div>
          </div>

          <div className="ui:mt-6 ui:grid ui:gap-4 ui:sm:grid-cols-2">
            <div className="ui:sm:col-span-2">{text("name", "Name", UserRound, "Enter your name", false)}</div>
            {text("department", "Department", Building2, "Enter department", true)}
            {text("designation", "Designation", Briefcase, "Enter designation", true)}

            {/* Employee ID (read-only) */}
            {employeeId && (
              <div className="ui:sm:col-span-2">
                <Label htmlFor="pf-employee-id" icon={IdCard}>Employee ID</Label>
                <input id="pf-employee-id" type="text" value={employeeId} disabled className={`${fieldClass} ui:bg-subtle`} />
                <p className="ui:mt-1.5 ui:text-[12px] ui:text-muted">Employee ID cannot be changed</p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="ui:mt-6 ui:flex ui:justify-end ui:gap-2 ui:border-t ui:border-line ui:pt-5">
            <Button onClick={onCancel} disabled={cancelDisabled}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={15} aria-hidden="true" className="ui:animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} aria-hidden="true" /> Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

Alert.propTypes = { tone: PropTypes.oneOf(["danger", "success"]).isRequired, children: PropTypes.node, onClose: PropTypes.func };
Label.propTypes = { htmlFor: PropTypes.string, icon: PropTypes.elementType, children: PropTypes.node };
ProfileForm.propTypes = {
  error: PropTypes.node,
  success: PropTypes.node,
  onDismissError: PropTypes.func,
  onDismissSuccess: PropTypes.func,
  onSubmit: PropTypes.func.isRequired,
  previewImage: PropTypes.string,
  previewAlt: PropTypes.string,
  initial: PropTypes.string,
  showRemove: PropTypes.bool,
  onRemoveImage: PropTypes.func,
  fileInputId: PropTypes.string,
  accept: PropTypes.string,
  onFileChange: PropTypes.func,
  values: PropTypes.shape({ name: PropTypes.string, department: PropTypes.string, designation: PropTypes.string }).isRequired,
  onChange: PropTypes.func.isRequired,
  maxLength: PropTypes.number,
  employeeId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onCancel: PropTypes.func,
  cancelDisabled: PropTypes.bool,
  saving: PropTypes.bool,
};

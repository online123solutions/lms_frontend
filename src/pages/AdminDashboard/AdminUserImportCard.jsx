import React, { useRef, useState } from "react";
import { downloadStudentsTemplate, uploadStudentsExcel } from "../../api/apiservice";
import { Download, FileSpreadsheet, FolderOpen, Upload, CheckCircle2 } from "lucide-react";
import { PageHeader, Panel, Button as UiButton, InlineError } from "../../components/ui";

const AdminUserImportCard = () => {
  const fileRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [resultMsg, setResultMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handlePick = () => fileRef.current?.click();

  const onFileChange = (e) => {
    const f = e.target.files?.[0];
    setResultMsg("");
    setErrorMsg("");
    if (!f) {
      setFileName("");
      return;
    }
    // Basic validation
    const valid =
      f.type.includes("sheet") ||
      f.name.endsWith(".xlsx") ||
      f.name.endsWith(".xls") ||
      f.name.endsWith(".csv");
    if (!valid) {
      setErrorMsg("Please select a valid Excel/CSV file (.xlsx, .xls, .csv).");
      e.target.value = "";
      setFileName("");
      return;
    }
    setFileName(f.name);
  };

  const handleDownloadTemplate = async () => {
    setErrorMsg("");
    setResultMsg("");
    const { success, error } = await downloadStudentsTemplate();
    if (!success) {
      setErrorMsg(
        typeof error === "string"
          ? error
          : "Failed to download template. Please try again."
      );
    } else {
      setResultMsg("Template downloaded.");
    }
  };

  const handleUpload = async () => {
    setErrorMsg("");
    setResultMsg("");
    const f = fileRef.current?.files?.[0];
    if (!f) {
      setErrorMsg("Please choose a file first.");
      return;
    }
    try {
      setIsUploading(true);
      const { success, data, error } = await uploadStudentsExcel(f);
      setIsUploading(false);

      if (!success) {
        setErrorMsg(
          typeof error === "string"
            ? error
            : error?.detail ||
              error?.message ||
              "Upload failed. Please check your file and try again."
        );
        return;
      }

      // You can adapt this to whatever your API returns: counts, errors, etc.
      const summary =
        typeof data === "string"
          ? data
          : data?.summary ||
            `Uploaded successfully${
              data?.created_count != null ? ` • Created: ${data.created_count}` : ""
            }${data?.updated_count != null ? ` • Updated: ${data.updated_count}` : ""}`;

      setResultMsg(summary || "Upload complete.");
      // reset file input (optional)
      fileRef.current.value = "";
      setFileName("");
    } catch (err) {
      setIsUploading(false);
      setErrorMsg("Unexpected error during upload.");
    }
  };

  return (
    <div className="ui-scope">
      <PageHeader
        title="Bulk Users"
        description="Download template & upload students via Excel"
        actions={
          <UiButton onClick={handleDownloadTemplate}>
            <Download size={16} aria-hidden="true" /> Download Template
          </UiButton>
        }
      />

      <Panel title="Upload students" description="Use the template so every column matches." className="ui:max-w-3xl">
        <div className="ui:flex ui:flex-col ui:gap-4 ui:p-5">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={onFileChange}
            style={{ display: "none" }}
          />

          <div className="ui:flex ui:flex-wrap ui:items-center ui:gap-4 ui:rounded-panel ui:border ui:border-dashed ui:border-line-strong ui:bg-subtle ui:p-4">
            <span className="ui:grid ui:size-11 ui:shrink-0 ui:place-items-center ui:rounded-control ui:bg-primary-soft ui:text-primary-text">
              <FileSpreadsheet size={20} aria-hidden="true" />
            </span>
            <div className="ui:min-w-[200px] ui:flex-1">
              <div className={`ui:truncate ui:text-[14px] ui:font-semibold ${fileName ? "ui:text-fg" : "ui:text-muted"}`}>{fileName || "No file chosen"}</div>
              <div className="ui:text-[12.5px] ui:text-muted">Accepted: .xlsx, .xls, .csv</div>
            </div>
            <div className="ui:flex ui:gap-2">
              <UiButton onClick={handlePick}>
                <FolderOpen size={16} aria-hidden="true" /> Choose File
              </UiButton>
              <UiButton variant="primary" disabled={isUploading || !fileName} onClick={handleUpload}>
                <Upload size={16} aria-hidden="true" /> {isUploading ? "Uploading..." : "Upload"}
              </UiButton>
            </div>
          </div>

          {resultMsg ? (
            <div role="status" className="ui:flex ui:items-start ui:gap-2 ui:rounded-control ui:border ui:border-success/30 ui:bg-success-soft ui:px-3 ui:py-2.5 ui:text-[13.5px] ui:text-success-text">
              <CheckCircle2 size={16} aria-hidden="true" className="ui:mt-0.5 ui:shrink-0" /> {resultMsg}
            </div>
          ) : null}
          {errorMsg ? <InlineError>{errorMsg}</InlineError> : null}
        </div>
      </Panel>
    </div>
  );
};

export default AdminUserImportCard;

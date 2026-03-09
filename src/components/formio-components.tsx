/**
 * Bootstrap-styled sub-components for @formio/react's FormGrid, SubmissionTable,
 * and FormEdit. These are injected via the `components` prop because those
 * library components ship with zero default styling and no wired-up onClick
 * handlers on interactive elements (e.g. action buttons, pagination buttons).
 */
import type { ReactNode } from 'react';
import type { FormGridProps, SubmissionTableProps, FormEdit } from '@formio/react';

// ---------------------------------------------------------------------------
// Shared pagination (used by both FormGrid and SubmissionTable)
// ---------------------------------------------------------------------------

const PaginationContainer = ({ children }: { children: ReactNode }) => (
  <nav aria-label="Page navigation" className="mt-3">
    <ul className="pagination mb-0">{children}</ul>
  </nav>
);

const PaginationButton = ({
  children,
  isActive,
  disabled,
  onClick,
}: {
  children: ReactNode;
  isActive?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <li className={`page-item${isActive ? ' active' : ''}${disabled ? ' disabled' : ''}`}>
    <button type="button" className="page-link" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  </li>
);

// ---------------------------------------------------------------------------
// FormGrid components
// ---------------------------------------------------------------------------

function actionVariant(name: string): string {
  const n = name.toLowerCase();
  if (n === 'delete') return 'btn btn-sm btn-outline-danger';
  if (n === 'edit') return 'btn btn-sm btn-outline-primary';
  return 'btn btn-sm btn-outline-secondary';
}

export const formGridComponents: FormGridProps['components'] = {
  Container: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),

  FormContainer: ({ children }: { children: ReactNode }) => (
    <div className="d-flex align-items-center justify-content-between gap-3 py-2 border-bottom">
      {children}
    </div>
  ),

  FormNameContainer: ({
    children,
    onClick,
  }: {
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <button
      type="button"
      className="btn btn-link p-0 text-start fw-semibold text-decoration-none text-dark"
      onClick={onClick}
    >
      {children}
    </button>
  ),

  FormActionsContainer: ({ children }: { children: ReactNode }) => (
    <div className="d-flex gap-1 flex-shrink-0">{children}</div>
  ),

  FormActionButton: ({
    action,
    onClick,
  }: {
    action: { name: string };
    onClick: () => void;
  }) => (
    <button type="button" className={actionVariant(action.name)} onClick={onClick}>
      {action.name}
    </button>
  ),

  PaginationContainer,
  PaginationButton,
};

// ---------------------------------------------------------------------------
// SubmissionTable components
// ---------------------------------------------------------------------------

export const submissionTableComponents: SubmissionTableProps['components'] = {
  Container: ({ children }: { children: ReactNode }) => (
    <div className="table-responsive">{children}</div>
  ),

  TableContainer: ({ children }: { children: ReactNode }) => (
    <table className="table table-hover align-middle mb-0">{children}</table>
  ),

  TableHeadContainer: ({ children }: { children: ReactNode }) => (
    <thead className="table-light">{children}</thead>
  ),

  TableHeaderRowContainer: ({ children }: { children: ReactNode }) => (
    <tr>{children}</tr>
  ),

  TableHeadCell: ({ children }: { children: ReactNode }) => (
    <th className="fw-semibold">{children}</th>
  ),

  TableBodyContainer: ({ children }: { children: ReactNode }) => (
    <tbody>{children}</tbody>
  ),

  TableBodyRowContainer: ({
    children,
    onClick,
  }: {
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <tr
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
      className={onClick ? 'table-row-clickable' : undefined}
    >
      {children}
    </tr>
  ),

  TableCell: ({ children }: { children: ReactNode }) => (
    <td>{children}</td>
  ),

  PaginationContainer,
  PaginationButton,
};

// ---------------------------------------------------------------------------
// FormEdit components
// ---------------------------------------------------------------------------

export const formEditComponents: Parameters<typeof FormEdit>[0]['components'] = {
  Container: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),

  SettingsFormContainer: ({ children }: { children: ReactNode }) => (
    <div className="mb-4">{children}</div>
  ),

  BuilderContainer: ({ children }: { children: ReactNode }) => (
    <div className="border rounded">{children}</div>
  ),

  SaveButtonContainer: ({ children }: { children: ReactNode }) => (
    <div className="d-flex justify-content-end mt-3">{children}</div>
  ),

  SaveButton: ({ onClick }: { onClick: () => void }) => (
    <button type="button" className="btn btn-primary" onClick={onClick}>
      Save Form
    </button>
  ),
};

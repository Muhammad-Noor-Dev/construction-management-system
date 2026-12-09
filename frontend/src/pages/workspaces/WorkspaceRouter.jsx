import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import AttendanceWorkspace from '../AttendanceWorkspace';
import { ModalRouter } from './WorkspaceModals';
import { ProjectsHome, ProjectDetail, SiteDetail } from './ProjectsWorkspace';
import { ClientsHome, ClientDetail } from './ClientsWorkspace';
import { ContractorsHome, ContractorDetail } from './ContractorsWorkspace';
import { EmployeesHome, EmployeeDetail, WorkforceHome } from './WorkforceWorkspace';
import { WarehousesHome, WarehouseDetail, InventoryHome, ItemDetail } from './InventoryWorkspace';
import { MaterialRequestsHome } from './RequestsWorkspace';
import { FinanceHome } from './FinanceWorkspace';
import { GenericHome, SettingsHome, AuditHome } from './AdminWorkspace';

export default function WorkspaceRouter({ root, routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const [stack, setStack] = useState(() => Array.isArray(routeStack) && routeStack.length ? routeStack : []);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');

  const current = stack[stack.length - 1] || { type: root };

  useEffect(() => {
    if (Array.isArray(routeStack) && routeStack.length) { setStack(routeStack); return; }
    if (!routeIds?.length) return;
    const id = Number(routeIds[0]);
    if (!Number.isInteger(id) || id <= 0) return;
    const detailByRoot = { projects: 'project', clients: 'client', contractors: 'contractor', warehouses: 'warehouse', inventory: 'item' };
    const detail = detailByRoot[root];
    if (detail) setStack([{ type: detail, id }]);
  }, [root, routeIds?.[0], routeStack]);

  function open(type, id, data = null) {
    const next = [...stack, { type, id, data }];
    setStack(next);
    onNavigate?.(root, next);
  }
  function back() {
    const next = stack.slice(0, -1);
    setStack(next);
    onNavigate?.(root, next);
  }
  function notify(message) {
    setToast(String(message || 'Something went wrong. Please try again.'));
    setTimeout(() => setToast(''), 6500);
  }

  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content;
  if (current.type === 'projects') content = <ProjectsHome {...common} />;
  else if (current.type === 'project') content = <ProjectDetail {...common} id={current.id} />;
  else if (current.type === 'site') content = <SiteDetail {...common} id={current.id} />;
  else if (current.type === 'clients') content = <ClientsHome {...common} />;
  else if (current.type === 'client') content = <ClientDetail {...common} id={current.id} />;
  else if (current.type === 'contractors') content = <ContractorsHome {...common} />;
  else if (current.type === 'contractor') content = <ContractorDetail {...common} id={current.id} />;
  else if (current.type === 'employees') content = <EmployeesHome {...common} />;
  else if (current.type === 'employee') content = <EmployeeDetail {...common} id={current.id} />;
  else if (current.type === 'warehouses') content = <WarehousesHome {...common} />;
  else if (current.type === 'warehouse') content = <WarehouseDetail {...common} id={current.id} />;
  else if (current.type === 'inventory') content = <InventoryHome {...common} />;
  else if (current.type === 'item') content = <ItemDetail {...common} id={current.id} />;
  else if (current.type === 'finance') content = <FinanceHome {...common} />;
  else if (current.type === 'issuances') content = <MaterialRequestsHome {...common} />;
  else if (current.type === 'workforce') content = <WorkforceHome {...common} />;
  else if (current.type === 'attendance') content = <AttendanceWorkspace token={token} user={user} notify={notify} />;
  else if (current.type === 'admin') content = <GenericHome {...common} title="Administration" icon={Users} endpoint="/users" />;
  else if (current.type === 'settings') content = <SettingsHome {...common} />;
  else if (current.type === 'audit') content = <AuditHome {...common} />;
  else content = <ProjectsHome {...common} />;
  return <>{content}<ModalRouter token={token} user={user} modal={modal} setModal={setModal} notify={notify} />{toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}

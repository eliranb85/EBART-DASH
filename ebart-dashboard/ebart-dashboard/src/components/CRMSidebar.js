import React, { useState } from 'react';
import { getMenuCategories } from '../config/menuConfig';
import './CRMSidebar.css';

const CRMSidebar = ({ activeTab, setActiveTab, artworksCount = 0, mobileOpen = false, onMobileClose }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState(() => {
    const cats = getMenuCategories(0);
    return Object.fromEntries(cats.map(c => [c.id, true]));
  });

  const categories = getMenuCategories(artworksCount);

  const toggleGroup = (id) => {
    setExpandedGroups(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleItemClick = (tabId) => {
    setActiveTab(tabId);
    onMobileClose?.();
  };

  return (
    <aside
      className={`crm-sidebar ${collapsed ? 'crm-sidebar--collapsed' : ''} ${mobileOpen ? 'crm-sidebar--mobile-open' : ''}`}
      aria-label="ניווט ראשי"
    >
      <div className="crm-sidebar__header">
        <span className="crm-sidebar__logo-text">EB Art</span>
        <button
          type="button"
          className="crm-sidebar__toggle"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'הרחב תפריט' : 'כווץ תפריט'}
          aria-expanded={!collapsed}
        >
          <span className="crm-sidebar__toggle-icon" aria-hidden="true">
            {collapsed ? '◀' : '▶'}
          </span>
        </button>
      </div>

      <nav className="crm-sidebar__nav" role="navigation">
        {categories.map((group) => {
          const isExpanded = expandedGroups[group.id];
          const hasActive = group.items.some(item => item.id === activeTab);

          return (
            <div key={group.id} className="crm-sidebar__group">
              <button
                type="button"
                className="crm-sidebar__group-title"
                onClick={() => !collapsed && toggleGroup(group.id)}
                aria-expanded={collapsed ? undefined : isExpanded}
                aria-controls={`sidebar-group-${group.id}`}
              >
                <span className="crm-sidebar__group-icon" aria-hidden="true">{group.icon}</span>
                {!collapsed && <span className="crm-sidebar__group-label">{group.label}</span>}
                {!collapsed && (
                  <span className="crm-sidebar__group-chevron" aria-hidden="true">
                    {isExpanded ? '▾' : '▸'}
                  </span>
                )}
              </button>

              <ul
                id={`sidebar-group-${group.id}`}
                className="crm-sidebar__list"
                role="menu"
                hidden={collapsed || !isExpanded}
              >
                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <li key={item.id} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        className={`crm-sidebar__item ${isActive ? 'crm-sidebar__item--active' : ''}`}
                        onClick={() => handleItemClick(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span className="crm-sidebar__item-icon" aria-hidden="true">{item.icon}</span>
                        {!collapsed && <span className="crm-sidebar__item-label">{item.label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

export default CRMSidebar;

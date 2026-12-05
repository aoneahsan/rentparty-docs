import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import NavbarNavLink from '@theme/NavbarItem/NavbarNavLink';
import NavbarItem from '@theme/NavbarItem';
import type { Props } from '@theme/NavbarItem/DropdownNavbarItem/Desktop';

/**
 * Docusaurus's desktop dropdown (theme-classic 3.10.2), the same in every way but one: Escape closes an open list,
 * including one that is open only because the pointer rests on it, and gives focus back to its button when focus was
 * inside (WCAG 1.4.13, A-030). A list closed under a resting pointer stays closed until the pointer leaves. It serves
 * the language globe, the footer's language button and Get Rent Party. Compare it with the original on every
 * Docusaurus upgrade.
 */
export default function DropdownNavbarItemDesktop({
  items,
  position,
  className,
  onClick: _onClick,
  ...props
}: Props): ReactNode {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      if (!dropdownRef.current || dropdownRef.current.contains(event.target as Node)) {
        return;
      }
      setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('focusin', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('focusin', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      const dropdown = dropdownRef.current;
      if (event.key !== 'Escape' || !dropdown) return;
      const hovered = dropdown.matches(':hover');
      if (!showDropdown && !hovered) return;
      setShowDropdown(false);
      if (hovered) setDismissed(true);
      if (dropdown.contains(document.activeElement)) {
        dropdown.querySelector<HTMLElement>(':scope > .navbar__link')?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [showDropdown]);

  const dropdownClassName = [
    'navbar__item',
    'dropdown',
    dismissed ? '' : 'dropdown--hoverable',
    position === 'right' ? 'dropdown--right' : '',
    showDropdown ? 'dropdown--show' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={dropdownRef} className={dropdownClassName} onMouseLeave={() => setDismissed(false)}>
      <NavbarNavLink
        aria-haspopup="true"
        aria-expanded={showDropdown}
        role="button"
        // As in the original: "#" keeps a dropdown with no link target focusable.
        href={props.to ? undefined : '#'}
        className={['navbar__link', className ?? ''].filter(Boolean).join(' ')}
        {...props}
        onClick={props.to ? undefined : (event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setShowDropdown(!showDropdown);
          }
        }}>
        {props.children ?? props.label}
      </NavbarNavLink>
      <ul className="dropdown__menu">
        {items.map((childItemProps, i) => (
          <NavbarItem isDropdownItem activeClassName="dropdown__link--active" {...childItemProps} key={i} />
        ))}
      </ul>
    </div>
  );
}

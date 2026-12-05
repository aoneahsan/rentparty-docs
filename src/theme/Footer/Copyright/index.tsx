import React, { type ReactNode } from 'react';
import Copyright from '@theme-original/Footer/Copyright';
import type CopyrightType from '@theme/Footer/Copyright';
import type { WrapperProps } from '@docusaurus/types';
import LocaleDropdownNavbarItem from '../../NavbarItem/LocaleDropdownNavbarItem';

type Props = WrapperProps<typeof CopyrightType>;

/**
 * The footer's last line (A-030, D-265): the language button first, then the byline. Its list is the navbar globe's
 * list and opens upward from the button.
 */
export default function CopyrightWrapper(props: Props): ReactNode {
  return (
    <div className="rp-footer-base">
      <LocaleDropdownNavbarItem variant="footer" dropdownItemsBefore={[]} dropdownItemsAfter={[]} />
      <Copyright {...props} />
    </div>
  );
}

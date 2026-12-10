/**
 * Navigation components.
 * @module components/theme/Navigation/Navigation
 */

import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { map } from 'lodash';
import cx from 'classnames';
import {
  NavItem,
  NavLink,
  UncontrolledDropdown,
  DropdownToggle,
  DropdownMenu,
  Row,
  Col,
  LinkList,
} from 'design-react-kit';
import { defineMessages, useIntl } from 'react-intl';
import {
  flattenToAppURL,
  hasBlocksData,
  getBlocksFieldname,
  getBlocksLayoutFieldname,
  getBaseUrl,
} from '@plone/volto/helpers';
import { UniversalLink, ConditionalLink } from '@plone/volto/components';
import { Icon } from 'design-comuni-plone-theme/components/ItaliaTheme';
import config from '@plone/volto/registry';
import { useMegaMenuKeyboard } from 'design-comuni-plone-theme/components/ItaliaTheme/MegaMenu/utils';

const messages = defineMessages({
  menu_selected: {
    id: 'Menu selezionato',
    defaultMessage: 'Menu selezionato',
  },
  view_all: {
    id: 'Vedi tutto',
    defaultMessage: 'Vedi tutto',
  },
});

const MEGAMENU_MAX_ROWS = 8;
const MEGAMENU_MAX_COLS = 3;

const isActive = (item, pathname) => {
  const paths = [...(item.navigationRoot || [])];

  if (item.showMoreLink?.length > 0) {
    paths.push(item.showMoreLink[0]);
  }
  if (item.linkUrl?.length > 0) {
    paths.push(item.linkUrl[0]);
  }

  return paths.reduce(
    (acc, path) =>
      acc ||
      flattenToAppURL(pathname).indexOf(flattenToAppURL(path['@id'])) > -1,
    false,
  );
};

const isChildActive = (itemUrl, pathname, exact = false) => {
  if (exact) {
    return itemUrl === pathname;
  }
  return pathname.indexOf(itemUrl) > -1;
};

const MegaMenu = ({ item, pathname, index = 0 }) => {
  const intl = useIntl();
  const blocksFieldname = getBlocksFieldname(item);
  const blocksLayoutFieldname = getBlocksLayoutFieldname(item);
  const isItemActive = isActive(item, pathname);

  const [menuStatus, setMenuStatus] = useState(false);

  const toggleId = `megamenu-toggle-${index}`;
  const panelId = `megamenu-panel-${index}`;

  const { onToggleKeyDown, onPanelKeyDown } = useMegaMenuKeyboard({
    menuStatus,
    setMenuStatus,
    toggleId,
    panelId,
  });

  const getAnchorTarget = (nodeElement) => {
    if (nodeElement.nodeName === 'A') {
      return nodeElement;
    } else if (nodeElement.parentElement?.nodeName === 'A') {
      return nodeElement.parentElement;
    } else {
      return null;
    }
  };

  useEffect(() => {
    const blocksClickListener = (e) => {
      const dropdownmenuLinks = [
        ...document.querySelectorAll('.dropdown-menu.show a'),
      ];

      if (
        dropdownmenuLinks?.length === 0 ||
        dropdownmenuLinks?.indexOf(getAnchorTarget(e.target)) < 0
      ) {
        return;
      }

      setMenuStatus(false);
    };

    document.body.addEventListener('click', blocksClickListener);

    return () =>
      document.body.removeEventListener('click', blocksClickListener);
  }, []);

  if (item.mode === 'simpleLink') {
    return item.linkUrl?.length > 0 ? (
      <NavItem tag="li" active={isItemActive}>
        <NavLink
          className={isItemActive ? 'focus--mouse' : ''}
          href={item.linkUrl === '' ? '/' : null}
          item={item.linkUrl[0]?.['@id'] ? item.linkUrl[0] : '#'}
          tag={UniversalLink}
          data-element={item.id_lighthouse}
          active={isItemActive}
          aria-label={item.title}
        >
          <span dangerouslySetInnerHTML={{ __html: item.title }}></span>
          {isItemActive && (
            <span className="visually-hidden">
              {intl.formatMessage(messages.menu_selected)}
            </span>
          )}
        </NavLink>
      </NavItem>
    ) : null;
  } else {
    //megamenu
    let hasBlocks = hasBlocksData(item);
    if (item?.blocks && Object.keys(item.blocks).length === 1) {
      let b = item.blocks[Object.keys(item.blocks)[0]];

      if (b['@type'] === 'text') {
        if (!b.text || b.text?.length === 0) {
          hasBlocks = false;
        }
        if (b.text?.blocks?.length > 0) {
          const empty_blocks = b.text.blocks.filter(
            (bb) => !bb.text || bb.text?.length === 0,
          ).length;

          if (empty_blocks === b.text.blocks.length) {
            //se sono tutti vuoti
            hasBlocks = false;
          }
        }
      }
      if (b['@type'] === 'slate') {
        if (b.plaintext?.length === 0) {
          hasBlocks = false;
        }
      }
    }

    const childrenGroups = [];
    const items = [];

    // const rows = item.navigationRoot?.reduce(
    //   (acc, navRoot) =>
    //     acc +
    //     (navRoot.items?.length > 1
    //       ? navRoot.items.length + 1
    //       : navRoot.items?.length || 0),
    //   0,
    // );
    // eslint-disable-next-line no-unused-expressions
    item.navigationRoot?.forEach((navRoot) => {
      if (item.navigationRoot.length > 1) {
        items.push({ ...navRoot, showAsHeader: true });
      }
      // eslint-disable-next-line no-unused-expressions
      navRoot.items?.forEach((subitem) => {
        items.push(subitem);
      });
    });

    let max_cols = hasBlocks ? 2 : MEGAMENU_MAX_COLS;
    // if (items.length < MEGAMENU_MAX_ROWS) {
    //   childrenGroups.push(items);
    // } else {
    //   let rows = Math.ceil(items.length / max_cols);

    //   rows = rows === 0 ? 1 : rows;
    //   let col = 0;

    //   let row_counter = 1;
    //   let is_last_row = false;
    //   let is_last_col = false;

    //   for (var i = 0; i < items.length; i++) {
    //     is_last_row = row_counter === rows;
    //     is_last_col = col === MEGAMENU_MAX_COLS - 1;

    //     if (!childrenGroups[col]) {
    //       childrenGroups.push([]);
    //     }

    //     /***************** Manage columns split *************** */
    //     if (
    //       !is_last_col &&
    //       is_last_row &&
    //       items[i].showAsHeader &&
    //       items[i].items?.length > 0
    //     ) {
    //       //se è una intestazione, non la mette come ultimo elemento della colonna, ma la mette dirattemente nella colonna successiva
    //       if (!childrenGroups[col + 1]) {
    //         childrenGroups.push([]);
    //       }
    //       childrenGroups[col + 1].push(items[i]);
    //       row_counter = 2;
    //       col++;
    //       continue;
    //     }

    //     if (
    //       row_counter === 1 &&
    //       !items[i]?.showAsHeader &&
    //       (!items[i + 1] || items[i + 1]?.showAsHeader) &&
    //       col > 0
    //     ) {
    //       //se l'elemento corrente viene messo da solo nella colonna successiva, lo metto in quella precedente.
    //       childrenGroups[col - 1].push(items[i]);
    //       continue;
    //     }

    //     if (!config.settings.siteProperties.splitMegamenuColumns) {
    //       if (item.navigationRoot?.length > 1) {
    //         //se c'è più di una root navigation
    //         if (row_counter === 1 && !items[i].showAsHeader && col > 0) {
    //           //se l'elemento corrente non è una intestazione, ed è il primo elemento della colonna, lo metto nella colonna precedente
    //           childrenGroups[col - 1].push(items[i]);
    //           continue;
    //         }
    //       }
    //     }

    //     /***************** end managing columns split *************** */

    //     childrenGroups[col].push(items[i]);
    //     row_counter++;
    //     if ((i + 1) % rows === 0 && col < MEGAMENU_MAX_COLS - 1) {
    //       col++;
    //       row_counter = 1;
    //     }
    //   }
    // }

    const showMoreLabel =
      item.showMoreText?.length > 0
        ? item.showMoreText
        : intl.formatMessage(messages.view_all);

    const MegaMenuItem = ({ item, className = 'list-item' }) => (
      <ConditionalLink
        item={item}
        title={item.title}
        condition={!!item['@id']}
        key={item['@id']}
        onClick={() => setMenuStatus(false)}
        className={cx(className, {
          active: isChildActive(flattenToAppURL(item['@id']), pathname, true),
        })}
        aria-current={
          isChildActive(flattenToAppURL(item['@id']), pathname, true)
            ? 'page'
            : undefined
        }
      >
        <span>{item.title}</span>
      </ConditionalLink>
    );

    return (
      <NavItem
        tag="li"
        className={isItemActive ? 'focus--mouse megamenu' : 'megamenu'}
        active={isItemActive}
      >
        <UncontrolledDropdown
          nav
          inNavbar
          isOpen={menuStatus}
          tag="div"
          toggle={() => setMenuStatus(!menuStatus)}
        >
          <DropdownToggle
            aria-haspopup
            color="secondary"
            nav
            role="button"
            id={toggleId}
            aria-controls={menuStatus ? panelId : undefined}
            onKeyDown={onToggleKeyDown}
          >
            <span dangerouslySetInnerHTML={{ __html: item.title }}></span>
            <Icon
              icon="it-expand"
              className={cx('megamenu-toggle-icon', { open: menuStatus })}
            />
          </DropdownToggle>
          {/* role="region" replaces reactstrap's hardcoded role="menu" */}
          <DropdownMenu
            flip
            tag="div"
            role="region"
            id={panelId}
            aria-labelledby={toggleId}
            onKeyDown={onPanelKeyDown}
            className="no-focus--mouse"
          >
            <Row>
              <Col lg={hasBlocks ? 6 : 12}>
                <LinkList
                  className="bordered megamenu-link-list"
                  aria-label={item.title ?? ''}
                  style={{
                    columnCount: max_cols,
                  }}
                >
                  {item.navigationRoot?.length > 1
                    ? //tante navigation root
                      item.navigationRoot.map((navRoot) =>
                        navRoot.items?.length > 1 ? (
                          <li key={navRoot['@id']} className="menu-section">
                            <header>
                              <h3
                                className={cx('list-item', {
                                  active: isChildActive(
                                    flattenToAppURL(navRoot['@id']),
                                    pathname,
                                  ),
                                })}
                              >
                                <MegaMenuItem
                                  item={navRoot}
                                  className="item-header"
                                />
                              </h3>
                            </header>
                            <ul>
                              {navRoot.items.map((child, idx) => (
                                <li
                                  key={child['@id']}
                                  className={cx({
                                    'column-start': idx === 0,
                                  })}
                                >
                                  <MegaMenuItem item={child} />
                                </li>
                              ))}
                            </ul>
                          </li>
                        ) : (
                          <li key={navRoot['@id']} className="menu-section">
                            <MegaMenuItem item={navRoot} />
                          </li>
                        ),
                      )
                    : item.navigationRoot?.[0]?.items?.map((child) => (
                        <li key={child['@id']}>
                          <MegaMenuItem item={child} />
                        </li>
                      ))}
                </LinkList>
              </Col>
              {hasBlocks && (
                <Col lg={6} className="m-4 m-lg-0 dropdownmenu-blocks-column">
                  {map(item[blocksLayoutFieldname].items, (block) => {
                    const blockType = item[blocksFieldname]?.[block]?.['@type'];
                    if (['title', 'pageDescription'].indexOf(blockType) > -1)
                      return null;

                    const Block =
                      config.blocks.blocksConfig[blockType]?.['view'] ?? null;
                    return Block !== null ? (
                      <Block
                        key={block}
                        id={block}
                        properties={item}
                        data={item[blocksFieldname][block]}
                        path={getBaseUrl(pathname || '')}
                      />
                    ) : (
                      <div key={block}>
                        {intl.formatMessage(messages.unknownBlock, {
                          block: item[blocksFieldname]?.[block]?.['@type'],
                        })}
                      </div>
                    );
                  })}
                </Col>
              )}
            </Row>

            {item.showMoreLink?.length > 0 && (
              <div className="it-external bottom-right">
                <Row>
                  <Col lg={8} />
                  <Col lg={4}>
                    <LinkList>
                      <li className="it-more text-end">
                        <UniversalLink
                          className="list-item medium"
                          item={item.showMoreLink[0]}
                          onClick={() => setMenuStatus(false)}
                          aria-label={`${showMoreLabel} ${item.title}`}
                        >
                          <span>{showMoreLabel}</span>
                          <Icon icon="it-arrow-right" />
                        </UniversalLink>
                      </li>
                    </LinkList>
                  </Col>
                </Row>
              </div>
            )}
          </DropdownMenu>
        </UncontrolledDropdown>
      </NavItem>
    );
  }
};

MegaMenu.propTypes = {
  pathname: PropTypes.string.isRequired,
  index: PropTypes.number,
  item: PropTypes.shape({
    title: PropTypes.string,
    url: PropTypes.string,
    items: PropTypes.arrayOf(
      PropTypes.shape({
        title: PropTypes.string,
        url: PropTypes.string,
      }),
    ),
  }).isRequired,
};

export default MegaMenu;

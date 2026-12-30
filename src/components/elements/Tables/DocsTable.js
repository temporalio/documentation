import React, { useState, useMemo } from "react";
import styles from "./DocsTable.module.css";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const SortIcon = () => (
  <svg className={styles.sortIcon} viewBox="0 0 10 14" width="10" height="14" aria-hidden="true">
    <path className={styles.sortUp} d="M5 0 10 5H0z" fill="currentColor" />
    <path className={styles.sortDown} d="M5 14 0 9h10z" fill="currentColor" />
  </svg>
);

export function DocsTable({ Columns, children, sortable = false, defaultSort = null }) {
  const [sortConfig, setSortConfig] = useState(() => {
    if (defaultSort && sortable) {
      return { key: defaultSort.column, direction: defaultSort.direction || 'asc' };
    }
    return { key: null, direction: null };
  });
  const childArray = React.Children.toArray(children);
  const columnsPerRow = Columns.length;

  const parseRows = () => {
    const rows = [];
    let currentRow = [];
    let currentCell = [];

    childArray.forEach((child) => {
      // Check if this is a DocsTableRow
      if (child.type === DocsTableRow) {
        // Parse the children of the row
        const rowChildren = React.Children.toArray(child.props.children);
        const rowCells = [];
        let cellContent = [];

        rowChildren.forEach((rowChild) => {
          if (rowChild.type === NewDocsCell) {
            // Extract content from NewDocsCell
            rowCells.push(rowChild.props.children);
          } else {
            cellContent.push(rowChild);
          }
        });

        // Add any remaining content as a cell
        if (cellContent.length > 0) {
          rowCells.push(cellContent.flat());
        }

        // Pad row to match column count
        while (rowCells.length < columnsPerRow) {
          rowCells.push("");
        }

        rows.push({ key: child.key ?? `row-${rows.length}`, cells: rowCells });
      }
      // Fallback to old parsing method for backward compatibility
      else if (child.type === NewDocsCell) {
        // If NewDocsCell has content, use it; otherwise use accumulated content
        const cellContent = child.props.children || (currentCell.length > 0 ? currentCell.flat() : null);
        currentRow.push(cellContent);
        currentCell = [];

        if (currentRow.length === columnsPerRow) {
          rows.push({ key: `row-${rows.length}`, cells: [...currentRow] });
          currentRow = [];
        }
      } else {
        currentCell.push(child);
      }
    });

    // Handle remaining cells from old method
    if (currentCell.length > 0) {
      currentRow.push(currentCell.flat());
    }

    if (currentRow.length > 0) {
      while (currentRow.length < columnsPerRow) {
        currentRow.push("");
      }
      rows.push({ key: `row-${rows.length}`, cells: [...currentRow] });
    }

    return rows;
  };

  const rawRows = useMemo(() => parseRows(), [children]);

  const extractTextContent = (element) => {
    if (typeof element === 'string') return element;
    if (typeof element === 'number') return element.toString();
    if (Array.isArray(element)) {
      return element.map(extractTextContent).join(' ');
    }
    if (React.isValidElement(element)) {
      return extractTextContent(element.props.children);
    }
    return '';
  };

  const sortedRows = useMemo(() => {
    if (!sortable || sortConfig.key === null) return rawRows;

    const factor = sortConfig.direction === 'desc' ? -1 : 1;
    // Array.prototype.sort is stable, so rows with equal values keep their order.
    return [...rawRows].sort(
      (a, b) =>
        factor *
        collator.compare(
          extractTextContent(a.cells[sortConfig.key]).trim(),
          extractTextContent(b.cells[sortConfig.key]).trim()
        )
    );
  }, [rawRows, sortConfig, sortable]);

  const handleSort = (columnIndex) => {
    if (!sortable) return;
    
    let direction = 'asc';
    if (sortConfig.key === columnIndex && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key: columnIndex, direction });
  };

  const ariaSort = (columnIndex) => {
    if (!sortable || sortConfig.key !== columnIndex) return undefined;
    return sortConfig.direction === 'desc' ? 'descending' : 'ascending';
  };

  const sortedColumn = sortable && sortConfig.key !== null ? Columns[sortConfig.key] : null;

  return (
    <>
      <table className={styles.table}>
        {Columns.length > 0 && (
          <thead>
            <tr>
              {Columns.map((col, index) => (
                <th key={index} scope="col" className={styles.header} aria-sort={ariaSort(index)}>
                  {sortable ? (
                    <button
                      type="button"
                      className={styles.sortButton}
                      aria-description="Sortable"
                      onClick={() => handleSort(index)}
                    >
                      {col}
                      <SortIcon />
                    </button>
                  ) : (
                    col
                  )}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex} className={styles.cell}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {sortable && (
        // One message per sort. The element is always rendered so screen
        // readers already track it when the first message arrives.
        <span role="status" className={styles.visuallyHidden}>
          {sortedColumn
            ? `Sorted by ${extractTextContent(sortedColumn)}, ${ariaSort(sortConfig.key)}, ${sortedRows.length} rows`
            : ''}
        </span>
      )}
    </>
  );
}

export function NewDocsCell({ children }) {
  return <>{children}</>;
}

export function DocsTableRow({ children }) {
  return <>{children}</>;
}

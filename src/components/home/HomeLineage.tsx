import Link from 'next/link'

import {Cover} from './Cover'
import type {LineageNode} from './compute'

export function HomeLineage({columns}: {columns: LineageNode[][]}) {
  if (columns.length === 0) return null

  return (
    <section
      aria-labelledby="home-lineage"
      className="mt-3.5 rounded-xl border border-border bg-surface px-3.5 pt-3 pb-4 min-[701px]:mt-6 min-[701px]:px-6 min-[701px]:pt-4 min-[701px]:pb-6"
    >
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id="home-lineage" className="text-body-lg font-semibold text-text">
          장르 계보
        </h2>
        <Link
          href="/genres"
          className="inline-flex min-h-11 items-center text-body-md text-accent transition-colors duration-200 hover:underline hover:underline-offset-4"
        >
          장르 모두 보기
        </Link>
      </div>
      <div className="mt-1.5 grid grid-cols-1 gap-x-8 min-[701px]:grid-cols-2 min-[1101px]:grid-cols-3">
        {columns.map((column, columnIndex) => (
          <ul key={columnIndex}>
            {column.map((node) => (
              <LineageItem key={node.id} node={node} level={0} />
            ))}
          </ul>
        ))}
      </div>
    </section>
  )
}

function LineageItem({node, level}: {node: LineageNode; level: number}) {
  return (
    <li>
      <Link
        href={`/genres/${node.slug}`}
        className={`flex min-h-11 items-center gap-2.5 border-b border-border py-1 transition-colors duration-150 hover:text-accent ${
          level === 0
            ? 'min-h-[52px] font-display text-[23px] leading-tight text-text'
            : 'text-body-md text-text'
        }`}
      >
        <span className="min-w-0">{node.name}</span>
        <span className="ml-auto flex gap-0.5">
          {node.covers.map((cover, index) => (
            <span
              key={`${node.id}-${index}`}
              className="relative h-[30px] w-[30px] overflow-hidden rounded-sm"
            >
              <Cover src={cover.src} alt="" sizes="30px" />
            </span>
          ))}
        </span>
        <b className="min-w-5 text-right font-sans text-meta-code font-medium text-text-muted">
          {node.artistCount}
        </b>
      </Link>
      {node.children.length > 0 ? (
        <ul className="ml-2 border-l border-border pl-3">
          {node.children.map((child) => (
            <LineageItem key={child.id} node={child} level={level + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

import I18N, { useTranslate } from 'components/I18N'
import useAcademicVideos from 'api/useAcademicVideos'
import { getHomeVideoCategories } from 'constants'
import React, { useId, useRef, useState } from 'react'
import VideoCard from './VideoCard'
import Spinner from 'components/Spinner'

const CategoryVideoSection = () => {
    const { videos: academicVideos, status: academicStatus } = useAcademicVideos()
    const categories = getHomeVideoCategories(academicVideos, academicStatus)
    const translateText = useTranslate()
    const sectionId = useId()
    const tabRefs = useRef([])
    const [firstCategory = {}] = categories
    const { id: firstCategoryId } = firstCategory
    const { length: categoryCount } = categories
    const [activeId, setActiveId] = useState(firstCategoryId)
    const { id: selectedId, videos = [], status } =
        categories.find(({ id }) => id === activeId) || firstCategory

    const handleTabKeyDown = (event, index) => {
        const { key } = event
        let nextIndex
        if (key === 'ArrowRight') {
            nextIndex = (index + 1) % categoryCount
        } else if (key === 'ArrowLeft') {
            nextIndex = (index - 1 + categoryCount) % categoryCount
        } else if (key === 'Home') {
            nextIndex = 0
        } else if (key === 'End') {
            nextIndex = categoryCount - 1
        } else {
            return
        }
        event.preventDefault()
        const { id } = categories[nextIndex]
        const { current } = tabRefs
        setActiveId(id)
        current[nextIndex]?.focus()
    }

    return (
        <section
            className="bg-[#e4f1f3] px-4 py-10 md:px-6 md:py-20 xl:px-10 xl:py-28"
            aria-label={translateText("類別影片")}
        >
            <div className="mx-auto w-full xl:max-w-[1200px] 2xl:max-w-[1400px]">
                <ul
                    role="tablist"
                    aria-label={translateText("影片類別")}
                    className="relative z-[1] -mb-px flex gap-3 pl-4 md:pl-6"
                >
                    {categories.map(({ id, title }, index) => (
                        <li key={id} role="presentation">
                            <button
                                id={`${sectionId}-tab-${id}`}
                                type="button"
                                role="tab"
                                aria-selected={selectedId === id}
                                aria-controls={`${sectionId}-panel`}
                                tabIndex={selectedId === id ? 0 : -1}
                                ref={(node) => {
                                    const { current } = tabRefs
                                    current[index] = node
                                }}
                                onClick={() => setActiveId(id)}
                                onKeyDown={(event) =>
                                    handleTabKeyDown(event, index)
                                }
                                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-t-[8px] border border-solid bg-white px-4 py-3 text-[16px] font-bold leading-6 transition-colors hover:text-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary md:px-6 md:text-[18px] ${
                                    selectedId === id
                                        ? 'border-gray-200 border-b-white text-main'
                                        : 'border-gray-200 text-primary'
                                }`}
                            >
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-current"
                                    aria-hidden="true"
                                />
                                <I18N>{title}</I18N>
                            </button>
                        </li>
                    ))}
                </ul>
                <div
                    id={`${sectionId}-panel`}
                    role="tabpanel"
                    aria-labelledby={`${sectionId}-tab-${selectedId}`}
                    tabIndex={0}
                    className="overflow-hidden rounded-[8px] border border-solid border-gray-200 bg-white py-4 pl-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary md:py-6 md:pl-6 xl:py-10 xl:px-6"
                >
                    {videos.length > 0 ? (
                        <ul
                            key={selectedId}
                            className="-my-2 -ml-2 flex snap-x snap-mandatory scroll-p-2 gap-4 overflow-x-auto overscroll-x-contain p-2 md:-mr-2 md:gap-6"
                        >
                            {videos.map(({ id, ...video }) => (
                                <li
                                    key={id}
                                    className="w-[160px] min-w-0 max-w-full shrink-0 snap-start last:mr-4 md:w-[260px] md:last:mr-6 xl:w-[calc(25%_-_18px)]"
                                >
                                    <VideoCard
                                        video={video}
                                        showDetails
                                        thumbnailClassName="!h-[100px] !pb-0 md:!h-0 md:!pb-[56.25%]"
                                    />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p
                            className="py-8 pr-4 text-center text-[14px] text-secondary md:pr-6 md:text-[16px] xl:pr-0"
                            role="status"
                        >
                            {status === 'loading'
                                ? <Spinner block className="" />
                                : translateText(status === 'error' ? '無法取得類別影片。' : '暫無資料')}
                        </p>
                    )}
                </div>
            </div>
        </section>
    )
}

export default React.memo(CategoryVideoSection)

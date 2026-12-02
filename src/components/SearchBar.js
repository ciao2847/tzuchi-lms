import I18N, { useTranslate } from 'components/I18N'
import React from 'react'

const SearchBar = () => {
    const translateText = useTranslate()
    return (
        <div className="flex justify-between my-[32px] md:my-[64px] mx-auto max-w-[800px] rounded-full border border-solid border-[#f0f0f0]">
            <div className="flex justify-center items-center p-[12px]">
                <i className="icon icon-search text-[24px]"></i>
            </div>
            <div className="flex-1">
                <input
                    className="w-full h-full outline-none bg-transparent px-2"
                    type="text"
                    name="search"
                    placeholder={translateText("請輸入關鍵字")}
                />
            </div>
            <button className="flex justify-center items-center py-[12px] px-[24px] rounded-full border-2 border-solid border-[#82be66] transition-all duration-300 hover:bg-[#E4F4DD]">
                <i className="icon icon-adv-fill text-[24px] text-[#82be66]"></i>
                <div className="hidden md:block ml-[4px] font-bold text-[#2d7316] text-[18px]">
                    <I18N>進階搜尋</I18N>
                </div>
            </button>
        </div>
    )
}

export default React.memo(SearchBar)

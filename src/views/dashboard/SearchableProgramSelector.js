import { useTranslate } from 'components/I18N'
import React, { useId } from 'react'
import RoundedSearchField from 'components/RoundedSearchField'
import Select from 'components/Select'
import MoreOptionsSelector from 'components/MoreOptionsSelector'
import Spinner from 'components/Spinner'
import KeywordSearchRow from 'components/KeywordSearchRow'
import useMedia from 'hooks/useMedia'
import useDashboardPreference from './useDashboardPreference'

const SearchableProgramSelector = ({ programs, selectedProgram, onChange, status, preferenceOwner, searchWithButtons = false }) => {
    const translateText = useTranslate()
    const searchId = useId()
    const isMobile = useMedia('(max-width: 767px)')
    const useMobileSearch = searchWithButtons && isMobile
    const [keyword, setKeyword] = useDashboardPreference(preferenceOwner, 'finished-keyword', '')
    const [submittedKeyword, setSubmittedKeyword] = useDashboardPreference(preferenceOwner, 'finished-query', '')
    const query = (searchWithButtons ? submittedKeyword : keyword).trim().toLocaleLowerCase()
    const matches = programs.filter(program => program.title.toLocaleLowerCase().includes(query))
    if (status === 'loading') return <Spinner block />
    return <div className="space-y-3 py-3 md:px-1">
        {useMobileSearch ? <Select
            aria-label={translateText("選擇學程")}
            value={matches.some(program => program.id === selectedProgram) ? selectedProgram : ''}
            className="!h-[42px] !rounded-none !border-[#1769d2] !bg-[#edf3fc] !px-5 !text-[13px] !text-[#0755cf]"
            menuClassName="!rounded-none"
            onChange={event => onChange(event.target.value)}
        >
            <option value="">{translateText("請選擇學程")}</option>
            {matches.map(program => <option key={program.id} value={program.id}>{program.title}</option>)}
        </Select> : <MoreOptionsSelector options={matches.map(program => ({ value: program.id, label: program.title }))}
            value={selectedProgram} onChange={onChange} ariaLabel="選擇學程" moreLabel="更多學程" emptyText={translateText("目前沒有更多學程")} />}
        {searchWithButtons ? <form role="search" aria-label={translateText("搜尋課程名稱")} onSubmit={event => { event.preventDefault(); setSubmittedKeyword(keyword) }}>
            <KeywordSearchRow id={searchId} rounded inline mobileIconActions label="課程名稱" placeholder={translateText("想找什麼課程呢？")}
                value={keyword} onChange={setKeyword} onClear={() => { setKeyword(''); setSubmittedKeyword('') }} />
        </form> : <RoundedSearchField value={keyword} onChange={setKeyword} />}
        {!matches.length && <p role="status" className="text-[14px] text-[#8292a7]">{status === 'idle' ? translateText("請先登入以查看學程") : translateText("暫無資料")}</p>}
    </div>
}

export default SearchableProgramSelector

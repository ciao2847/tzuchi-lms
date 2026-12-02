import { useTranslate } from 'components/I18N'
import AutoSwitchLink from 'components/AutoSwitchLink'
import React from 'react'
import { useParams, useLocation } from 'react-router-dom'
import ThumbFrame from 'components/ThumbFrame'
import BtnCollection from 'components/BtnCollection'

const PhotoCard = ({ data }) => {
    const translateText = useTranslate()
	const { conditions, id: photoId, photographerId } = useParams()
	const { pathname } = useLocation()
	const { id, title, src, photographer } = data
	let urlPrefix = '/zh-tw/photo/'
	if (pathname.includes('/explore')) {
		urlPrefix = `/zh-tw/explore/photo/`
	}
	if (conditions) {
		urlPrefix = `/zh-tw/explore/${conditions}/photo/`
	}
	if (photoId || photographerId) {
		urlPrefix = `/zh-tw/photographer/${photographer.id}/photo/`
	}

	return (
		<div className="w-full relative">
			<AutoSwitchLink
				className="block w-full relative hover:shadow-lg rounded transition-all duration-300"
				href={`${urlPrefix}${id}`}
			>
				<ThumbFrame
					src={src}
					alt={translateText("圖說")}
					ratio="1by1"
					isRounded={true}
				/>
			</AutoSwitchLink>
			<BtnCollection className="m-[4px] absolute top-0 right-0" data={id} />
		</div>
	)
}

export default React.memo(PhotoCard)

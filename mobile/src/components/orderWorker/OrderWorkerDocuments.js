import React from 'react';
import {PremiumCard, CardTitle, CardContent} from '../premium';
import AttachmentsList from '../AttachmentsList';

/**
 * Карточка с документами заказа для экрана исполнителя
 * 
 * @param {Object} props
 * @param {Array} props.documentFiles - Массив файлов-документов
 * @param {Function} props.onView - Обработчик просмотра файла
 * @param {Function} props.onDownload - Обработчик скачивания файла
 * @param {Function} props.t - Функция перевода
 */
const OrderWorkerDocuments = ({documentFiles, onView, onDownload, t}) => {
  if (!documentFiles || documentFiles.length === 0) {
    return null;
  }

  return (
    <PremiumCard>
      <CardTitle>
        {t('Documents')} ({documentFiles.length})
      </CardTitle>
      <CardContent>
        <AttachmentsList
          attachments={documentFiles}
          onView={onView}
          onDownload={onDownload}
          showBorder={false}
        />
      </CardContent>
    </PremiumCard>
  );
};

export default OrderWorkerDocuments;



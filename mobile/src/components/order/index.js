/**
 * Экспорт всех компонентов заказа
 */

// Компоненты создания заказа
export {default as CategorySelector} from './CategorySelector';
export {default as SubcategorySelector} from './SubcategorySelector';
export {default as OrderBasicInfoStep} from './OrderBasicInfoStep';
export {default as OrderDetailsStep} from './OrderDetailsStep';

// Компоненты просмотра деталей заказа (простой стиль как StandardInput)
export {default as OrderFieldDisplay} from './OrderFieldDisplay';
export {default as OrderCategoriesSimple} from './OrderCategoriesSimple';
export {default as OrderPropertyDetailsSimple} from './OrderPropertyDetailsSimple';
export {default as OrderLocationSimple} from './OrderLocationSimple';

// Компоненты списка заказов (карточки Premium)
// DEPRECATED: Используйте компоненты из ../premium/
// Оставлены для обратной совместимости
export {default as OrderCardPremium} from './OrderCardPremium';
export {default as OrderStatusBadge} from './OrderStatusBadge';
export {default as OrderCardHeader} from './OrderCardHeader';
export {default as OrderCardTitle} from './OrderCardTitle';
export {default as OrderCardMetaInfo} from './OrderCardMetaInfo';
export {default as OrderCardFooter} from './OrderCardFooter';

// Новые Premium компоненты (рекомендуется использовать их)
export {OrderCard} from '../premium';

// Старые компоненты (карточный стиль) - оставляем для совместимости
export {default as OrderStatusCard} from './OrderStatusCard';
export {default as OrderBudgetCard} from './OrderBudgetCard';
export {default as OrderCategoriesCard} from './OrderCategoriesCard';
export {default as OrderTitleCard} from './OrderTitleCard';
export {default as OrderPropertyDetails} from './OrderPropertyDetails';
export {default as OrderDateCard} from './OrderDateCard';
export {default as OrderLocationCard} from './OrderLocationCard';
export {default as OrderDescriptionCard} from './OrderDescriptionCard';
export {default as OrderFilesCarousel} from './OrderFilesCarousel';

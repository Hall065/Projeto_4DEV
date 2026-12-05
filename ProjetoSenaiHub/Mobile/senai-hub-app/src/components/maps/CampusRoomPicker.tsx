import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { AppButton, SearchField } from '@/components/common/VisualPrimitives';
import { FilterChoice } from '@/components/common/AdvancedFilters';
import { CAMPUS_BLOCKS, type CampusBlockId } from '@/constants/campusBlocks';
import { getCampusRoomById, listCampusRoomsForBlock } from '@/utils/campusRoomsCatalog';
import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';

export function CampusRoomPicker({ value, onChange, disabled = false }: {
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const selected = getCampusRoomById(value);
  const [block, setBlock] = useState<CampusBlockId | ''>(selected?.blockId ?? '');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const normalized = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const rooms = listCampusRoomsForBlock(block).filter((room) =>
    `${room.id} ${room.label}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(normalized)
  );
  return (
    <View style={{ gap: 8 }}>
      <AppButton
        label={selected ? `Bloco ${selected.blockId} · ${selected.label}` : 'Selecionar sala no mapa'}
        variant="secondary"
        disabled={disabled}
        accessibilityState={{ expanded }}
        aria-expanded={Platform.OS === 'web' ? expanded : undefined}
        onPress={() => setExpanded((open) => !open)}
      />
      {expanded && !disabled ? <>
        <FilterChoice label={t('Bloco')} value={block} options={CAMPUS_BLOCKS.map(({ id, name }) => ({ value: id, label: name }))} onChange={(id) => setBlock(id as CampusBlockId | '')} />
        <SearchField placeholder={t('Buscar sala por nome ou código')} value={query} onChangeText={setQuery} />
        <ScrollView nestedScrollEnabled style={{ maxHeight: 210 }}>
          {rooms.map((room) => (
            <AppButton
              key={room.id}
              label={`${room.id} · ${room.label}`}
              variant={room.id === value ? 'primary' : 'secondary'}
              accessibilityState={{ selected: room.id === value }}
              aria-pressed={Platform.OS === 'web' ? room.id === value : undefined}
              wrapperStyle={{ marginBottom: 6 }}
              onPress={() => { onChange(room.id); setExpanded(false); }}
            />
          ))}
          {!rooms.length ? <Text style={{ color: theme.textMuted }}>{t('Nenhuma sala encontrada.')}</Text> : null}
        </ScrollView>
        <AppButton label="Sem sala vinculada" variant="ghost" onPress={() => { onChange(''); setExpanded(false); }} />
      </> : null}
    </View>
  );
}

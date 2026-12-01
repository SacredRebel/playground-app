
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { ProjectNode } from '@/hooks/useProjects';
import { X, Palette, Type, FileText } from 'lucide-react';

interface NodeCustomizationPanelProps {
  node: ProjectNode | null;
  onClose: () => void;
  onUpdateNode: (node: ProjectNode) => void;
  onDeleteNode: (nodeId: string) => void;
}

const COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', 
  '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6366F1'
];

const SHAPES = [
  { value: 'circle', label: 'Circle' },
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'star', label: 'Star' },
];

export function NodeCustomizationPanel({ 
  node, 
  onClose, 
  onUpdateNode, 
  onDeleteNode 
}: NodeCustomizationPanelProps) {
  if (!node) return null;

  const updateNode = (updates: Partial<ProjectNode>) => {
    onUpdateNode({ ...node, ...updates });
  };

  return (
    <Card className="fixed right-4 top-24 w-80 z-20 max-h-[calc(100vh-120px)] overflow-auto">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg">Customize Node</CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Basic Properties */}
        <div className="space-y-2">
          <Label htmlFor="node-title">Title</Label>
          <Input
            id="node-title"
            value={node.title}
            onChange={(e) => updateNode({ title: e.target.value })}
            placeholder="Node title"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="node-description">Description</Label>
          <Input
            id="node-description"
            value={node.description || ''}
            onChange={(e) => updateNode({ description: e.target.value })}
            placeholder="Short description"
          />
        </div>

        {/* Shape Selection */}
        <div className="space-y-2">
          <Label>Shape</Label>
          <Select 
            value={node.shape || 'rectangle'} 
            onValueChange={(value) => updateNode({ shape: value as ProjectNode['shape'] })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHAPES.map(shape => (
                <SelectItem key={shape.value} value={shape.value}>
                  {shape.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Color Selection */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Color
          </Label>
          <div className="grid grid-cols-5 gap-2">
            {COLORS.map(color => (
              <button
                key={color}
                className={`w-8 h-8 rounded border-2 transition-all ${
                  node.color === color ? 'border-gray-800 scale-110' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
                onClick={() => updateNode({ color })}
              />
            ))}
          </div>
          <Input
            type="color"
            value={node.color || '#3B82F6'}
            onChange={(e) => updateNode({ color: e.target.value })}
            className="w-full h-10"
          />
        </div>

        {/* Font Size */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Type className="h-4 w-4" />
            Font Size: {node.fontSize || 14}px
          </Label>
          <Slider
            value={[node.fontSize || 14]}
            onValueChange={([value]) => updateNode({ fontSize: value })}
            min={10}
            max={24}
            step={1}
          />
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <Label htmlFor="node-notes" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Notes
          </Label>
          <Textarea
            id="node-notes"
            value={node.notes || ''}
            onChange={(e) => updateNode({ notes: e.target.value })}
            placeholder="Additional notes about this node..."
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="pt-4 border-t space-y-2">
          <Button 
            variant="destructive" 
            size="sm" 
            className="w-full"
            onClick={() => onDeleteNode(node.id)}
          >
            Delete Node
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

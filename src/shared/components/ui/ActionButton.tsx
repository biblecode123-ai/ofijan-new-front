import React, { useState } from 'react';
import { Trash2, Edit, Save, LogIn, UserPlus, Upload, Download, Check, X, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/shared/components/ui/button';
import { cn } from './utils';

/** Props of the shared Button (incl. native button attrs + variant/size). */
type ButtonProps = React.ComponentProps<typeof Button>;

type ActionType = 'delete' | 'edit' | 'save' | 'login' | 'register' | 'upload' | 'download' | 'approve' | 'reject' | 'search';

interface ActionButtonProps extends ButtonProps {
  actionType: ActionType;
  onClick: () => Promise<void> | void;
  label?: string;
  isIconOnly?: boolean;
}

// Animation variants based on Ofijan Motion System
const animations = {
  delete: { icon: Trash2, animate: { rotate: -20 }, exit: { opacity: 0, x: -20 } },
  edit: { icon: Edit, animate: { x: [0, 5, 0] } },
  save: { icon: Save, animate: { scale: [1, 1.1, 1] } },
  login: { icon: LogIn, animate: { x: 2 } },
  register: { icon: UserPlus, animate: { scale: 1.1 } },
  upload: { icon: Upload, animate: { y: -2 } },
  download: { icon: Download, animate: { y: 2 } },
  approve: { icon: Check, animate: { scale: 1.2 } },
  reject: { icon: X, animate: { rotate: 90 } },
  search: { icon: Search, animate: { scale: 1.1 } },
};

export const ActionButton: React.FC<ActionButtonProps> = ({ 
  actionType,
  onClick,
  label,
  isIconOnly = false,
  className,
  disabled,
  ...props 
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const variant = animations[actionType];
  const Icon = variant.icon;

  const handleClick = async () => {
    if (isAnimating || disabled) return;
    setIsAnimating(true);
    await onClick();
    setIsAnimating(false);
  };

  return (
    <Button
      variant={actionType === 'delete' ? 'destructive' : 'default'}
      className={cn("relative overflow-hidden group", className)}
      onClick={handleClick}
      disabled={isAnimating || disabled}
      {...props}
    >
      <div className="flex items-center gap-2">
        <motion.div animate={isAnimating ? variant.animate : { rotate: 0, x: 0, y: 0, scale: 1 }}>
          <Icon size={18} />
        </motion.div>
        
        {!isIconOnly && label && (
          <motion.span animate={isAnimating && actionType === 'delete' ? { opacity: 0 } : { opacity: 1 }}>
            {label}
          </motion.span>
        )}
      </div>
    </Button>
  );
};

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/shared/components/ui/button';
import { cn } from './utils';

/** Props of the shared Button (incl. native button attrs + variant/size). */
type ButtonProps = React.ComponentProps<typeof Button>;

interface DeleteButtonProps extends ButtonProps {
  onDelete: () => Promise<void> | void;
  label?: string;
  isIconOnly?: boolean;
}

export const DeleteButton: React.FC<DeleteButtonProps> = ({ 
  onDelete, 
  label = "Delete", 
  isIconOnly = false,
  className,
  disabled,
  ...props 
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [isLidOpen, setIsLidOpen] = useState(false);

  const handleClick = async () => {
    if (isAnimating || disabled) return;
    
    setIsAnimating(true);
    setIsLidOpen(true);
    
    // Simulate eating animation
    await new Promise(resolve => setTimeout(resolve, 600));
    
    await onDelete();
    
    setIsLidOpen(false);
    setIsAnimating(false);
  };

  return (
    <Button
      variant="destructive"
      className={cn("relative overflow-hidden group", className)}
      onClick={handleClick}
      disabled={isAnimating || disabled}
      onMouseEnter={() => !isAnimating && setIsLidOpen(true)}
      onMouseLeave={() => !isAnimating && setIsLidOpen(false)}
      {...props}
    >
      <div className="flex items-center gap-2">
        <motion.div
          animate={isLidOpen ? { rotate: -20, y: -2 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Trash2 size={18} />
        </motion.div>
        
        {!isIconOnly && (
          <AnimatePresence>
            {!isAnimating && (
              <motion.span
                initial={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20, scale: 0.8 }}
                transition={{ duration: 0.3 }}
              >
                {label}
              </motion.span>
            )}
          </AnimatePresence>
        )}
      </div>
    </Button>
  );
};

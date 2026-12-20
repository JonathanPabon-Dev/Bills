import * as React from 'react';
import PropTypes from 'prop-types';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button-variants';

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  );
});

Button.displayName = 'Button';
Button.propTypes = {
  className: PropTypes.string,
  variant: PropTypes.oneOf([
    'primary',
    'accent',
    'success',
    'danger',
    'outline',
    'ghost',
    'muted',
    'link',
  ]),
  size: PropTypes.oneOf(['sm', 'md', 'lg', 'icon', 'iconSm']),
  asChild: PropTypes.bool,
};

// Exportar el componente
export { Button };

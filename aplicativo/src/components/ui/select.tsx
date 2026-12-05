import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ListFilter } from 'lucide-react';

function juntarClasses(...classes: Array<string | undefined | false>): string {
	return classes.filter(Boolean).join(' ');
}

const Select = SelectPrimitive.Root;
const SelectValue = SelectPrimitive.Value;

type SelectTriggerProps = React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
	variante?: 'texto' | 'icone';
	'aria-label'?: string;
};

const SelectTrigger = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Trigger>,
	SelectTriggerProps
>(({ className, children, variante = 'texto', ...props }, ref) => (
	<SelectPrimitive.Trigger
		ref={ref}
		className={juntarClasses(
			'inline-flex h-9 items-center rounded-lg border border-cor-borda bg-cor-fundo text-xs font-medium text-cor-fonte-primaria transition-colors hover:bg-cor-superficie-neutra focus:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/30 disabled:cursor-not-allowed disabled:opacity-50',
			variante === 'icone'
				? 'w-9 justify-center'
				: 'justify-between gap-2 px-3 [&>span]:line-clamp-1',
			className,
		)}
		{...props}
	>
		{variante === 'icone' ? (
			<ListFilter className="size-4" strokeWidth={1.5} aria-hidden="true" />
		) : (
			<>
				{children}
				<SelectPrimitive.Icon asChild>
					<ChevronDown
						className="size-3.5 shrink-0 text-cor-fonte-secundaria"
						strokeWidth={1.5}
						aria-hidden="true"
					/>
				</SelectPrimitive.Icon>
			</>
		)}
	</SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = 'popper', sideOffset = 4, ...props }, ref) => (
	<SelectPrimitive.Portal>
		<SelectPrimitive.Content
			ref={ref}
			position={position}
			sideOffset={sideOffset}
			className={juntarClasses(
				'z-50 max-h-80 min-w-[10rem] overflow-hidden rounded-xl border border-cor-borda bg-cor-superficie text-cor-fonte-primaria shadow-sutil data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
				className,
			)}
			{...props}
		>
			<SelectPrimitive.Viewport className="p-1.5">{children}</SelectPrimitive.Viewport>
		</SelectPrimitive.Content>
	</SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
	React.ElementRef<typeof SelectPrimitive.Item>,
	React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
	<SelectPrimitive.Item
		ref={ref}
		className={juntarClasses(
			'relative flex w-full cursor-pointer select-none items-center rounded-lg py-2 pl-8 pr-3 text-xs font-medium outline-none transition-colors focus:bg-cor-fundo data-[state=checked]:bg-cor-primaria-suave/60 data-[state=checked]:text-cor-primaria-escura data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
			className,
		)}
		{...props}
	>
		<span className="absolute left-2.5 flex size-3.5 items-center justify-center">
			<SelectPrimitive.ItemIndicator>
				<Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
			</SelectPrimitive.ItemIndicator>
		</span>
		<SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
	</SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };